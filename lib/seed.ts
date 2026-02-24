import { ID } from "react-native-appwrite";
import * as FileSystem from "expo-file-system/legacy";
import { appwriteConfig, databases, storage } from "./appwrite";
import dummyData from "./data";

interface Category {
    name: string;
    description: string;
}

interface Customization {
    name: string;
    price: number;
    type: "topping" | "side" | "size" | "crust" | string;
}

interface MenuItem {
    name: string;
    description: string;
    image_url: string;
    price: number;
    rating: number;
    calories: number;
    protein: number;
    category_name: string;
    customization: string[];
}

interface DummyData {
    categories: Category[];
    customization: Customization[];
    menu: MenuItem[];
}

const data = dummyData as DummyData;

async function clearAll(collectionId: string): Promise<void> {
    const list = await databases.listDocuments(
        appwriteConfig.databaseId,
        collectionId
    );

    await Promise.all(
        list.documents.map((doc) =>
            databases.deleteDocument(appwriteConfig.databaseId, collectionId, doc.$id)
        )
    );
}

async function clearStorage(): Promise<void> {
    const list = await storage.listFiles(appwriteConfig.bucketId);

    await Promise.all(
        list.files.map((file) =>
            storage.deleteFile(appwriteConfig.bucketId, file.$id)
        )
    );
}

async function uploadImageToStorage(imageUrl: string) {
    // 1. Download the image to a local temp file
    const fileName = imageUrl.split("/").pop() || `file-${Date.now()}.jpg`;
    // @ts-ignore
    const localUri = FileSystem.cacheDirectory + fileName;

    const { uri } = await FileSystem.downloadAsync(imageUrl, localUri);

    // 2. Get the file size
    // @ts-ignore
    const fileInfo = await FileSystem.getInfoAsync(uri, { size: true });
    const fileSize = fileInfo.exists ? (fileInfo as any).size ?? 0 : 0;

    // 3. Build the file object Appwrite expects
    const fileObj = {
        name: fileName,
        type: "image/jpeg",
        size: fileSize,
        uri: uri,
    };

    // 4. Upload to Appwrite
    const file = await storage.createFile(
        appwriteConfig.bucketId,
        ID.unique(),
        fileObj
    );

    const url = storage.getFileViewURL(appwriteConfig.bucketId, file.$id);
    console.log("Generated URL:", url); // 👈 log to inspect the URL
    return url;
}

async function seed(): Promise<void> {
    // 1. Clear all
    await clearAll(appwriteConfig.categoriesCollectionId);
    await clearAll(appwriteConfig.customizationsCollectionId);
    await clearAll(appwriteConfig.menuCollectionId);
    await clearAll(appwriteConfig.menuCustomizationCollectionId);
    await clearStorage();

    // 2. Create Categories
    const categoryMap: Record<string, string> = {};
    for (const cat of data.categories) {
        const doc = await databases.createDocument(
            appwriteConfig.databaseId,
            appwriteConfig.categoriesCollectionId,
            ID.unique(),
            cat
        );
        categoryMap[cat.name] = doc.$id;
        console.log("✅ Category created:", cat.name);
    }

    // 3. Create Customizations
    const customizationMap: Record<string, string> = {};
    for (const cus of data.customization) {
        const doc = await databases.createDocument(
            appwriteConfig.databaseId,
            appwriteConfig.customizationsCollectionId,
            ID.unique(),
            {
                name: cus.name,
                price: cus.price,
                type: cus.type,
            }
        );
        customizationMap[cus.name] = doc.$id;
        console.log("✅ Customization created:", cus.name);
    }

    // 4. Create Menu Items
    const menuMap: Record<string, string> = {};
    for (const item of data.menu) {
        try {
            console.log("⏳ Uploading image for:", item.name);

            const uploadedImage = await uploadImageToStorage(item.image_url);

            console.log("✅ Image uploaded for:", item.name);

            const doc = await databases.createDocument(
                appwriteConfig.databaseId,
                appwriteConfig.menuCollectionId,
                ID.unique(),
                {
                    name: item.name,
                    description: item.description,
                    image_url: uploadedImage,
                    price: item.price,
                    rating: item.rating,
                    calories: item.calories,
                    protein: item.protein,
                    categories: categoryMap[item.category_name],
                }
            );

            menuMap[item.name] = doc.$id;

            // 5. Create menu_customizations
            for (const cusName of item.customization) {
                await databases.createDocument(
                    appwriteConfig.databaseId,
                    appwriteConfig.menuCustomizationCollectionId,
                    ID.unique(),
                    {
                        menu: doc.$id,
                        customization: customizationMap[cusName],
                    }
                );
            }

            console.log("✅ Menu item seeded:", item.name);

        } catch (error) {
            console.log("❌ Failed for:", item.name);
            console.log(error);
        }
    }

    console.log("✅ Seeding complete.");
}

export default seed;
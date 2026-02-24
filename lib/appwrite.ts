import {Account, Avatars, Client, Databases, ID, Query,Storage} from "react-native-appwrite";
import {CreateUserParams, GetMenuParams, SignInParams} from "@/type";

export const appwriteConfig={
    endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!,
    projectID: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!,
    platform: "com.jsm.foodOrdering",
    databaseId: '6983aa00001c6b46e2cc',
    userCollectionId: 'user',
    categoriesCollectionId: 'categories',
    menuCollectionId:'menu',
    bucketId: '6998c41000227299d7c0',
    customizationsCollectionId: 'customization',
    menuCustomizationCollectionId: 'menu-customization',
}
console.log("Endpoint:", process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT);
export const client = new Client();

client
      .setEndpoint(appwriteConfig.endpoint)
      .setProject(appwriteConfig.projectID)
      .setPlatform(appwriteConfig.platform)

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
const avatars = new Avatars(client);

export const creatUser = async ({ email , password , name}:CreateUserParams) =>{
   try{
       const newAccount = await account.create(ID.unique(),email , password , name)
       if(!newAccount) throw Error;

       await signIn({ email , password });

       const avatarUrl = avatars.getInitialsURL(name)

    const newUser =  await databases.createDocument(
           appwriteConfig.databaseId,
           appwriteConfig.userCollectionId,
           ID.unique(),
           {
               accountID: newAccount.$id,
               email, name , avatar:avatarUrl
           }
       );

   }catch(e){
       throw new Error(e as  string)
   }
}

export const signIn = async ({ email, password }:SignInParams) =>{
     try{
        const session = await account.createEmailPasswordSession(email, password);
     }catch(e){
         throw new Error(e as  string)
     }
}

export const getCurrentUser = async()=>{
    try{
       const currentAccount = await account.get();
       if(!currentAccount) throw Error;

       const currentUser = await databases.listDocuments(
           appwriteConfig.databaseId,
           appwriteConfig.userCollectionId,
           [Query.equal('accountID', currentAccount.$id)]
       )

        if(!currentUser) throw Error;

        return currentUser.documents[0];
    }catch(e){
        console.log(e);
        throw new Error(e as  string);
    }
}

export const getMenu = async({category, query}: GetMenuParams) => {
    try {
        const queries: string[] = [];

        if(category) queries.push(Query.equal('categories', category));
        if(query) queries.push(Query.search('name', query)); // 👈 changed from equal to search

        const menus = await databases.listDocuments(
            appwriteConfig.databaseId,
            appwriteConfig.menuCollectionId,
            queries,
        )
        return menus.documents;
    } catch(e) {
        throw new Error(e as string)
    }
}

export const getCategories = async()=>{
    try{
        const categories = await databases.listDocuments(
            appwriteConfig.databaseId,
            appwriteConfig.categoriesCollectionId,

        )
        return categories.documents;
    }catch(e){
        throw new Error(e as  string);
    }
}
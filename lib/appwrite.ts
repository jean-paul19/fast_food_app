import {Account, Avatars, Client, Databases, ID, Query} from "react-native-appwrite";
import {CreateUserParams, SignInParams} from "@/type";
import {error} from "@expo/fingerprint/cli/build/utils/log";



export const appwriteConfig={
    endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!,
    platform: "com.jsm.foodOrdering",
    projectID: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!,
    databaseId: '6983aa00001c6b46e2cc',
    userCollectionId: 'user',
}

export const client = new Client();

client
      .setEndpoint(appwriteConfig.endpoint)
      .setProject(appwriteConfig.projectID)
      .setPlatform(appwriteConfig.platform)

export const account = new Account(client);
export const databases = new Databases(client);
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
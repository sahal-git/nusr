
import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from './supabase';

interface CloudinaryResponse {
    secure_url: string;
    public_id: string;
    [key: string]: any;
}

export const uploadToCloudinary = async (
    fileUri: string,
    folderName: string
): Promise<{ secure_url: string; public_id: string }> => {
    const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName) {
        throw new Error('Cloudinary Cloud Name not found. Please set EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME in .env');
    }

    if (!uploadPreset) {
        throw new Error('Cloudinary Upload Preset not found. Please set EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env (ensure it is Unsigned)');
    }

    // Read file as Base64
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
        encoding: 'base64',
    });

    const fileExt = fileUri.split('.').pop()?.toLowerCase() || 'jpg';
    const mimeType = fileExt === 'png' ? 'image/png' : 'image/jpeg';
    const dataUri = `data:${mimeType};base64,${base64}`;

    const formData = new FormData();
    formData.append('file', dataUri);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folderName);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
            method: 'POST',
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error?.message || `Upload failed with status ${response.status}`);
    }


    return {
        secure_url: data.secure_url,
        public_id: data.public_id,
    };
};

export const deleteFromCloudinary = async (publicId: string): Promise<boolean> => {
    try {
        const { data, error } = await supabase.functions.invoke('delete-cloudinary-asset', {
            body: { public_id: publicId }
        });

        if (error) {
            console.error('Edge function error:', error);
            console.error('Error details:', JSON.stringify(error, null, 2));
            return false;
        }

        if (data?.error) {
            console.error('Cloudinary deletion error:', data.error);
            return false;
        }

        console.log('Successfully deleted from Cloudinary:', publicId);
        return true;
    } catch (err) {
        console.error('Error deleting from Cloudinary:', err);
        return false;
    }
};

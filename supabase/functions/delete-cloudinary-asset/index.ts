import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Utility to create SHA-1 hash for signature
async function sha1(str: string) {
    const enc = new TextEncoder();
    const data = enc.encode(str);
    const hash = await crypto.subtle.digest("SHA-1", data);
    return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

serve(async (req) => {
    // CORS implementation
    if (req.method === 'OPTIONS') {
        return new Response('ok', {
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST',
                'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
            },
        });
    }

    try {
        const { public_id } = await req.json();

        if (!public_id) {
            throw new Error('Missing public_id');
        }

        const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
        const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
        const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');

        console.log('Environment check:', {
            hasCloudName: !!cloudName,
            hasApiKey: !!apiKey,
            hasApiSecret: !!apiSecret,
            public_id
        });

        if (!cloudName || !apiKey || !apiSecret) {
            throw new Error(`Missing Cloudinary configuration: cloudName=${!!cloudName}, apiKey=${!!apiKey}, apiSecret=${!!apiSecret}`);
        }

        // Prepare parameters for signature
        const timestamp = Math.round(new Date().getTime() / 1000).toString();

        // Sort parameters alphabetically for signature: public_id, timestamp
        const paramsToSign = `public_id=${public_id}&timestamp=${timestamp}${apiSecret}`;
        const signature = await sha1(paramsToSign);

        const formData = new FormData();
        formData.append('public_id', public_id);
        formData.append('api_key', apiKey);
        formData.append('timestamp', timestamp);
        formData.append('signature', signature);

        console.log('Calling Cloudinary destroy API for:', public_id);

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
            {
                method: 'POST',
                body: formData,
            }
        );

        const result = await response.json();
        console.log('Cloudinary response:', result);

        if (result.result !== 'ok' && result.result !== 'not found') {
            throw new Error(result.error?.message || `Failed to delete asset: ${JSON.stringify(result)}`);
        }

        return new Response(
            JSON.stringify({ success: true, result }),
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
            }
        );

    } catch (error) {
        console.error('Edge function error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return new Response(
            JSON.stringify({
                error: errorMessage,
                stack: error instanceof Error ? error.stack : undefined
            }),
            {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
            }
        );
    }
});

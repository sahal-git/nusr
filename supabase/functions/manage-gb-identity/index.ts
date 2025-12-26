import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false,
                },
            }
        )

        const { action, gb_number, mobile, name, user_id } = await req.json()

        if (action === 'create') {
            if (!gb_number || !mobile) {
                throw new Error('Missing required fields: gb_number and mobile are required')
            }

            // Check for existing user with this email to prevent "AuthApiError: User already registered" being vague
            const email = `${gb_number}@generalbody.ml`

            // Create Auth User
            const { data: userData, error: userError } = await supabaseClient.auth.admin.createUser({
                email: email,
                password: mobile,
                user_metadata: {
                    role: 'gb',
                    mobile: mobile,
                    full_name: name
                },
                email_confirm: true
            })

            if (userError) throw userError
            if (!userData.user) throw new Error('User creation failed')

            // Create Profile
            // Using upsert just in case, though it should be new
            const { error: profileError } = await supabaseClient
                .from('profiles')
                .insert({
                    id: userData.user.id,
                    user_role: 'gb',
                    full_name: name,
                    mobile: mobile
                })

            if (profileError) {
                console.error('Profile creation failed, rolling back auth user:', profileError)
                await supabaseClient.auth.admin.deleteUser(userData.user.id)
                throw new Error(`Profile creation failed: ${profileError.message}`)
            }

            return new Response(
                JSON.stringify({ user_id: userData.user.id }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
            )

        } else if (action === 'demote') {
            if (!user_id) throw new Error('Missing user_id for demotion')

            const { error: deleteError } = await supabaseClient.auth.admin.deleteUser(user_id)

            if (deleteError) throw deleteError

            return new Response(
                JSON.stringify({ success: true }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
            )
        }

        throw new Error(`Invalid action: ${action}`)

    } catch (error: any) {
        return new Response(
            JSON.stringify({ error: error.message }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        )
    }
})

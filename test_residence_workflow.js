
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testResidenceWorkflow() {
    const randomNum = Math.floor(Math.random() * 1000000);
    const houseNo = `TEST-${randomNum}`;
    const mobile = '999888777';
    const testName = 'Workflow Test User';

    let step1 = 'FAIL';
    let step2 = 'FAIL';
    let step3 = 'FAIL';
    let userId = null;
    let residenceId = null;

    try {
        // Execute RPC to create residence
        const { data: createData, error: createError } = await supabase.rpc('create_residence_with_user', {
            p_name: testName,
            p_house_no: houseNo,
            p_building_no: 'Test Block',
            p_floor: '1',
            p_phone: mobile,
            p_email: null,
            p_move_in_date: ''
        });

        if (createError) {
            console.error('RPC Error:', createError);
            throw new Error('RPC failed');
        }

        userId = createData.user_id;

        // STEP 1: Check Residence Creation
        const { data: residenceData, error: residenceError } = await supabase
            .from('residences')
            .select('*')
            .eq('house_no', houseNo)
            .single();

        if (!residenceError && residenceData && residenceData.user_id === userId) {
            step1 = 'PASS';
            residenceId = residenceData.id;
        }

        // STEP 2: Check Supabase Auth Registration
        // We can't directly query auth.users via client, but we can verify by attempting login
        const loginEmail = `${houseNo.toLowerCase()}@residence.ml`;
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email: loginEmail,
            password: mobile,
        });

        if (!authError && authData.user && authData.user.id === userId) {
            step2 = 'PASS';
            // Sign out to clean up
            await supabase.auth.signOut();
        }

        // STEP 3: Check Profile Generation
        const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (!profileError && profileData && profileData.user_role === 'residence' && profileData.phone === mobile) {
            step3 = 'PASS';
        }

    } catch (error) {
        console.error('Test Error:', error);
    }

    // Output
    console.log(`Step 1 (Residence): ${step1}`);
    console.log(`Step 2 (Supa Auth): ${step2}`);
    console.log(`Step 3 (Profile): ${step3}`);
    console.log(`Overall Workflow Status: ${step1 === 'PASS' && step2 === 'PASS' && step3 === 'PASS' ? 'SUCCESS' : 'FAILURE'}`);
}

testResidenceWorkflow();

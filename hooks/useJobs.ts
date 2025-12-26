import { useState, useEffect } from 'react';
import { supabase, Job } from '../lib/supabase';
import { useUser } from '@/contexts/UserContext';

export interface JobApplication {
    id: string;
    job_id: string;
    applicant_id: string;
    status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
    created_at: string;
    applicant_name?: string;
    biodata?: string;
    contact_info?: string;
    jobs?: Job;
    profiles?: {
        full_name: string;
        email: string;
        avatar_url: string;
    };
}

export function useJobs() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchJobs = async () => {
        try {
            setLoading(true);
            setError(null);

            const { data, error: fetchError } = await supabase
                .from('jobs')
                .select('*')
                .eq('is_active', true)
                .order('created_at', { ascending: false });

            if (fetchError) throw fetchError;

            setJobs(data || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
            console.error('Error fetching jobs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, []);

    const createJob = async (jobData: Omit<Job, 'id' | 'created_at' | 'updated_at'>) => {
        try {
            const { data, error: createError } = await supabase
                .from('jobs')
                .insert([jobData])
                .select()
                .single();

            if (createError) throw createError;

            await fetchJobs(); // Refresh the list
            return { data, error: null };
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to create job';
            console.error('Error creating job:', err);
            return { data: null, error: errorMessage };
        }
    };

    const updateJob = async (id: string, jobData: Partial<Job>) => {
        try {
            const { data, error: updateError } = await supabase
                .from('jobs')
                .update({ ...jobData, updated_at: new Date().toISOString() })
                .eq('id', id)
                .select()
                .single();

            if (updateError) throw updateError;

            await fetchJobs(); // Refresh the list
            return { data, error: null };
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to update job';
            console.error('Error updating job:', err);
            return { data: null, error: errorMessage };
        }
    };

    const deleteJob = async (id: string) => {
        try {
            // Soft delete by setting is_active to false
            const { error: deleteError } = await supabase
                .from('jobs')
                .update({ is_active: false, updated_at: new Date().toISOString() })
                .eq('id', id);

            if (deleteError) throw deleteError;

            await fetchJobs(); // Refresh the list
            return { error: null };
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to delete job';
            console.error('Error deleting job:', err);
            return { error: errorMessage };
        }
    };


    return {
        jobs,
        loading,
        error,
        fetchJobs,
        createJob,
        updateJob,
        deleteJob,
    };
}

export function useJob(id: string) {
    const [job, setJob] = useState<Job | null>(null);
    const [myApplications, setMyApplications] = useState<JobApplication[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchJob = async () => {
        try {
            setLoading(true);
            setError(null);

            const { data, error: fetchError } = await supabase
                .from('jobs')
                .select('*')
                .eq('id', id)
                .single();

            if (fetchError) throw fetchError;

            setJob(data);

            // Fetch user's applications for this job
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data: applications, error: appsError } = await supabase
                    .from('job_applications')
                    .select('*')
                    .eq('job_id', id)
                    .eq('applicant_id', user.id)
                    .order('created_at', { ascending: false });

                if (appsError) throw appsError;
                setMyApplications(applications || []);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch job');
            console.error('Error fetching job:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) {
            fetchJob();
        }
    }, [id]);

    return {
        job,
        myApplications,
        loading,
        error,
        fetchJob,
    };
}

export function useJobApplications() {
    const [applications, setApplications] = useState<JobApplication[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchApplications = async () => {
        try {
            setLoading(true);
            setError(null);

            const { data, error: fetchError } = await supabase
                .from('job_applications')
                .select(`
                    *,
                    jobs (*),
                    profiles (
                        full_name,
                        email,
                        avatar_url
                    )
                `)
                .order('created_at', { ascending: false });

            if (fetchError) throw fetchError;

            setApplications(data || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch applications');
            console.error('Error fetching applications:', err);
        } finally {
            setLoading(false);
        }
    };

    const applyForJob = async (
        jobId: string,
        applicantId: string,
        details: { applicant_name: string; biodata: string; contact_info: string }
    ) => {
        try {
            const { data, error: applyError } = await supabase
                .from('job_applications')
                .insert([
                    {
                        job_id: jobId,
                        applicant_id: applicantId,
                        ...details
                    }
                ])
                .select()
                .single();

            if (applyError) {
                // Unique constraint is no longer enforced for (job_id, applicant_id), 
                // but keeping error handling general is good
                throw applyError;
            }

            return { data, error: null };
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to apply for job';
            return { data: null, error: errorMessage };
        }
    };

    const updateApplicationStatus = async (id: string, status: string) => {
        try {
            const { error: updateError } = await supabase
                .from('job_applications')
                .update({ status })
                .eq('id', id);

            if (updateError) throw updateError;

            await fetchApplications();
            return { error: null };
        } catch (err) {
            return { error: err instanceof Error ? err.message : 'Failed to update status' };
        }
    };

    useEffect(() => {
        fetchApplications();
    }, []);

    return {
        applications,
        loading,
        error,
        fetchApplications,
        applyForJob,
        updateApplicationStatus
    };
}
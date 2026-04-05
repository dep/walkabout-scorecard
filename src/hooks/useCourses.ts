import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Course } from '../types';

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('name');
    if (error) setError(error.message);
    else setCourses((data ?? []) as Course[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  return { courses, loading, error, refetch: fetchCourses };
}

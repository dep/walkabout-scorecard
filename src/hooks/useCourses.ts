import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Course } from '../types';
import { useAuth } from '../providers/AuthProvider';
import { COURSES } from '../constants/courses';

const DEMO_COURSES: Course[] = COURSES.map((c, i) => ({
  id: `demo-course-${i}`,
  name: c.name,
  difficulty: c.difficulty,
  total_par: c.total_par,
  hole_pars: c.hole_pars,
  created_at: '2024-01-01T00:00:00Z',
}));

export function useCourses() {
  const { isDemo } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    if (isDemo) {
      setCourses(DEMO_COURSES);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('name');
    if (error) setError(error.message);
    else setCourses((data ?? []) as Course[]);
    setLoading(false);
  }, [isDemo]);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  return { courses, loading, error, refetch: fetchCourses };
}

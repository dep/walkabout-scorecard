import React, { useState, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text, Searchbar, Card, Chip, ActivityIndicator } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCourses } from '../../../src/hooks/useCourses';
import { Course } from '../../../src/types';
import { useMatchStore } from '../../../src/store/matchStore';

export default function SelectCourseScreen() {
  const { courses, loading } = useCourses();
  const { setCourse } = useMatchStore();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'regular' | 'hard'>('regular');

  const filtered = useMemo(() => {
    let list = courses.filter(c => c.difficulty === difficulty);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q));
    }
    return list;
  }, [courses, difficulty, search]);

  function handleSelect(course: Course) {
    setCourse(course);
    router.push('/(app)/match/select-players');
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Searchbar
        placeholder="Search courses"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
        iconColor="#2E7D32"
      />
      <View style={styles.difficultyRow}>
        <Chip
          selected={difficulty === 'regular'}
          onPress={() => setDifficulty('regular')}
          selectedColor="#2E7D32"
          style={styles.chip}
        >
          Easy
        </Chip>
        <Chip
          selected={difficulty === 'hard'}
          onPress={() => setDifficulty('hard')}
          selectedColor="#2E7D32"
          style={styles.chip}
        >
          Hard
        </Chip>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={c => c.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => handleSelect(item)} mode="elevated">
            <Card.Content style={styles.cardContent}>
              <View style={styles.cardLeft}>
                <Text variant="titleSmall" style={styles.courseName}>{item.name}</Text>
                <Text variant="bodySmall" style={styles.par}>Par {item.total_par} · 18 holes</Text>
              </View>
              <Text variant="bodySmall" style={[styles.badge, difficulty === 'hard' && styles.badgeHard]}>
                {difficulty === 'hard' ? 'Hard' : 'Easy'}
              </Text>
            </Card.Content>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F8E9' },
  search: { margin: 16, backgroundColor: '#FFFFFF' },
  difficultyRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  chip: { backgroundColor: '#F1F8E9' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: { marginVertical: 4 },
  cardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLeft: { flex: 1 },
  courseName: { fontWeight: '600', color: '#1B5E20' },
  par: { color: '#6B9B6E', marginTop: 2 },
  badge: { backgroundColor: '#C8E6C9', color: '#1B5E20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, fontSize: 11, fontWeight: '600' },
  badgeHard: { backgroundColor: '#FFCDD2', color: '#B71C1C' },
});

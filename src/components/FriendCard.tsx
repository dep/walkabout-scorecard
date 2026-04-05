import React from 'react';
import { StyleSheet } from 'react-native';
import { List, Avatar } from 'react-native-paper';
import { Profile } from '../types';

interface Props {
  profile: Profile;
  onPress?: () => void;
  right?: React.ReactNode;
}

function ProfileAvatar({ username }: { username: string }) {
  return (
    <Avatar.Text
      size={40}
      label={username.slice(0, 2).toUpperCase()}
      style={{ backgroundColor: '#A5D6A7' }}
      labelStyle={{ color: '#1B5E20' }}
    />
  );
}

export function FriendCard({ profile, onPress, right }: Props) {
  return (
    <List.Item
      title={profile.display_name ?? profile.username}
      description={`@${profile.username}`}
      left={() => <ProfileAvatar username={profile.username} />}
      right={right ? () => right as React.ReactElement : undefined}
      onPress={onPress}
      style={styles.item}
      titleStyle={styles.title}
      descriptionStyle={styles.desc}
    />
  );
}

const styles = StyleSheet.create({
  item: { paddingHorizontal: 16 },
  title: { color: '#1B5E20', fontWeight: '600' },
  desc: { color: '#6B9B6E' },
});

/**
 * Satya Setu — Root Entry Screen
 * Directs user to Login or Role-Based Panel Navigator
 */

import React from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useAuth } from '@/lib/AuthProvider';
import { DesignTokens as DT } from '@/constants/design-tokens';
import {
  LoginScreen,
  AdminPanelNavigator,
  StaffPanelNavigator,
  RegistrarPanelNavigator,
} from '@/screens';

export default function Index() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={DT.color.primary} />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (!role) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={DT.color.primary} />
      </View>
    );
  }

  switch (role) {
    case 'admin':
      return <AdminPanelNavigator />;
    case 'registrar':
      return <RegistrarPanelNavigator />;
    case 'staff':
    default:
      return <StaffPanelNavigator />;
  }
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: DT.color.background,
  },
});

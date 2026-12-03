/**
 * ResponsiveModal — Adaptive Dialog Component
 * Centered modal on tablet & desktop with maximum width constraint.
 * Touch-friendly bottom-sheet or full card on mobile.
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { DesignTokens as DT } from '@/constants/design-tokens';

interface ResponsiveModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  maxWidth?: number;
}

export default function ResponsiveModal({
  visible,
  onClose,
  children,
  title,
  maxWidth,
}: ResponsiveModalProps) {
  const { isMobile, maxModalWidth, height } = useResponsive();

  const targetMaxWidth = maxWidth ?? (isMobile ? '94%' : maxModalWidth);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoid}
          >
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.card,
                  {
                    maxWidth: targetMaxWidth as any,
                    maxHeight: height * 0.88,
                  },
                ]}
              >
                {title && (
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>{title}</Text>
                    <TouchableOpacity
                      onPress={onClose}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.7}
                    >
                      <X size={20} color={DT.color.textSecondary} />
                    </TouchableOpacity>
                  </View>
                )}
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {children}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: DT.spacing.md,
  },
  keyboardAvoid: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.lg,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    ...DT.shadow.modal,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.md,
    paddingBottom: DT.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: DT.color.borderLight,
  },
  modalTitle: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
});

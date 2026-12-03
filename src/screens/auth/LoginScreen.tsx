/**
 * LoginScreen — Satya Setu Institutional Portal
 * Fully responsive for Mobile, Tablet & Desktop:
 * • Mobile: Distraction-free, single-column touch-friendly form
 * • Tablet & Desktop: Institutional 2-column hero + form layout
 * • Keyboard avoidance and safe area insets
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';

export default function LoginScreen() {
  const { signIn, loading } = useAuth();
  const { isSmallMobile, isMobile, isTabletOrDesktop, isLandscape, width, screenPadding } = useResponsive();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your Staff ID / Email and password.');
      return;
    }
    setError(null);
    const { error: authError } = await signIn(email.trim(), password);
    if (authError) {
      const errMsg = authError.message || authError.error_description || 'Invalid credentials. Please verify your ID and password.';
      setError(errMsg);
    }
  };

  const showTwoColumn = isTabletOrDesktop && (isLandscape || width >= 860);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: screenPadding },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.mainLayout, showTwoColumn && styles.mainLayoutTwoColumn]}>
            {/* ── Institutional Hero (Visible on all, expanded on Tablet/Desktop) ──── */}
            <View style={[styles.heroSection, showTwoColumn && styles.heroSectionDesktop]}>
              <View style={styles.logoContainer}>
                <Image
                  source={require('../../../assets/images/logo.png')}
                  style={[styles.logoImage, showTwoColumn && styles.logoImageLarge]}
                  resizeMode="contain"
                />
              </View>
              <Text style={[styles.brandTitle, showTwoColumn && styles.brandTitleLarge]}>
                SATYA SETU
              </Text>
              <Text style={styles.brandSubtitle}>
                Shree Satya Prakash School
              </Text>
              <Text style={styles.portalTag}>Academic & Staff Portal</Text>

              {showTwoColumn && (
                <View style={styles.institutionalMeta}>
                  <View style={styles.metaRow}>
                    <ShieldCheck size={16} color={DT.color.primary} />
                    <Text style={styles.metaText}>AI Biometric Facial Recognition</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <GraduationCap size={16} color={DT.color.primary} />
                    <Text style={styles.metaText}>Integrated CBSE Academic System</Text>
                  </View>
                </View>
              )}
            </View>

            {/* ── Login Form Card ─────────────────── */}
            <View style={[styles.card, showTwoColumn && styles.cardDesktop]}>
              <Text style={styles.formTitle}>Sign In</Text>
              <Text style={styles.formSubtitle}>Enter your staff credentials to continue</Text>

              {/* Quick Dev Autofill Buttons */}
              <View style={styles.demoFillContainer}>
                <Text style={styles.demoFillLabel}>Quick Test Roles:</Text>
                <View style={styles.demoFillRow}>
                  <TouchableOpacity
                    style={[styles.demoFillBtn, email.toLowerCase().includes('admin') && styles.demoFillBtnActive]}
                    onPress={() => {
                      setEmail('admin@satyasetu.edu');
                      setPassword('Admin@123');
                      setError(null);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.demoFillBtnText, email.toLowerCase().includes('admin') && styles.demoFillBtnTextActive]}>
                      Admin
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.demoFillBtn, (email.toLowerCase().includes('staff') || email.toLowerCase().includes('sunita') || email.toLowerCase().includes('rajvi')) && styles.demoFillBtnActive]}
                    onPress={() => {
                      setEmail('staff@satyasetu.edu');
                      setPassword('Staff@123');
                      setError(null);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.demoFillBtnText, (email.toLowerCase().includes('staff') || email.toLowerCase().includes('sunita') || email.toLowerCase().includes('rajvi')) && styles.demoFillBtnTextActive]}>
                      Staff
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.demoFillBtn, (email.toLowerCase().includes('registrar') || email.toLowerCase().includes('gate')) && styles.demoFillBtnActive]}
                    onPress={() => {
                      setEmail('registrar@satyasetu.edu');
                      setPassword('Registrar@123');
                      setError(null);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.demoFillBtnText, (email.toLowerCase().includes('registrar') || email.toLowerCase().includes('gate')) && styles.demoFillBtnTextActive]}>
                      Registrar
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Staff ID / Email Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Staff ID or Email</Text>
                <View style={styles.inputWrapper}>
                  <KeyRound size={18} color={DT.color.textMuted} strokeWidth={1.8} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. SSP-ADM-001 or email"
                    placeholderTextColor={DT.color.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoCorrect={false}
                  />
                </View>
              </View>

              {/* Password Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Password</Text>
                <View style={styles.inputWrapper}>
                  <Lock size={18} color={DT.color.textMuted} strokeWidth={1.8} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor={DT.color.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    returnKeyType="go"
                    onSubmitEditing={handleSignIn}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    activeOpacity={0.7}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={DT.color.textMuted} strokeWidth={1.8} />
                    ) : (
                      <Eye size={18} color={DT.color.textMuted} strokeWidth={1.8} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Remember Me Option */}
              <View style={styles.optionsRow}>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setRememberDevice(!rememberDevice)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, rememberDevice && styles.checkboxChecked]}>
                    {rememberDevice && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                  <Text style={styles.checkboxLabel}>Remember this device</Text>
                </TouchableOpacity>
              </View>

              {/* Error Message */}
              {error && (
                <View style={styles.errorBox}>
                  <AlertCircle size={16} color={DT.color.danger} strokeWidth={2} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Primary Sign In Button */}
              <TouchableOpacity
                style={[styles.signInBtn, loading && { opacity: 0.7 }]}
                onPress={handleSignIn}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.btnContent}>
                    <Text style={styles.signInBtnText}>Sign In</Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Footer ──────────────────────────── */}
          <View style={styles.footer}>
            <Text style={styles.footerHelp}>Need help signing in? Contact School Administration Desk</Text>
            <Text style={styles.footerVersion}>Satya Setu System • Academic Session 2024–25</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: DT.color.background,
  },
  scrollContent: {
    paddingVertical: DT.spacing.xl,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  mainLayout: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },
  mainLayoutTwoColumn: {
    maxWidth: 880,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 48,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: DT.spacing.xl,
  },
  heroSectionDesktop: {
    flex: 1,
    alignItems: 'flex-start',
    marginBottom: 0,
    paddingLeft: DT.spacing.md,
  },
  logoContainer: {
    marginBottom: DT.spacing.sm,
  },
  logoImage: {
    width: 68,
    height: 68,
  },
  logoImageLarge: {
    width: 84,
    height: 84,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: DT.color.textPrimary,
    letterSpacing: 1.5,
  },
  brandTitleLarge: {
    fontSize: 28,
  },
  brandSubtitle: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 2,
  },
  portalTag: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    backgroundColor: DT.color.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: DT.radius.full,
    marginTop: 6,
    fontWeight: '600',
    fontSize: 11,
  },
  institutionalMeta: {
    marginTop: DT.spacing.lg,
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 13,
  },
  card: {
    width: '100%',
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.xl,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    ...DT.shadow.sm,
  },
  cardDesktop: {
    flex: 1,
    maxWidth: 440,
  },
  formTitle: {
    ...DT.font.h2,
    color: DT.color.textPrimary,
    marginBottom: 4,
  },
  formSubtitle: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginBottom: DT.spacing.md,
  },
  demoFillContainer: {
    backgroundColor: DT.color.surfaceDim,
    padding: 10,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
  },
  demoFillLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DT.color.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  demoFillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  demoFillBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: DT.radius.sm,
    backgroundColor: DT.color.surface,
    borderWidth: 1,
    borderColor: DT.color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoFillBtnActive: {
    backgroundColor: DT.color.primary,
    borderColor: DT.color.primary,
  },
  demoFillBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: DT.color.textSecondary,
  },
  demoFillBtnTextActive: {
    color: '#FFFFFF',
  },
  fieldGroup: {
    marginBottom: DT.spacing.md,
  },
  fieldLabel: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.border,
    paddingHorizontal: DT.spacing.sm,
    height: 48,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    ...DT.font.bodyMd,
    color: DT.color.textPrimary,
    paddingVertical: 0,
  },
  eyeBtn: {
    padding: 6,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: DT.spacing.lg,
    marginTop: 2,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: DT.color.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: DT.color.surface,
  },
  checkboxChecked: {
    backgroundColor: DT.color.primary,
    borderColor: DT.color.primary,
  },
  checkboxLabel: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DT.color.dangerBg,
    borderRadius: DT.radius.md,
    padding: DT.spacing.sm,
    marginBottom: DT.spacing.md,
    gap: 8,
  },
  errorText: {
    ...DT.font.bodySm,
    color: DT.color.danger,
    flex: 1,
    fontSize: 12,
  },
  signInBtn: {
    backgroundColor: DT.color.primary,
    borderRadius: DT.radius.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    ...DT.shadow.sm,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signInBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  footer: {
    alignItems: 'center',
    marginTop: DT.spacing.xl,
    paddingHorizontal: DT.spacing.md,
  },
  footerHelp: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    textAlign: 'center',
    fontSize: 12,
  },
  footerVersion: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    marginTop: 4,
    fontSize: 11,
    textAlign: 'center',
  },
});

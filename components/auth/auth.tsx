import { useAuth } from "@/hooks/use-auth";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

const textColor = "#F7F4EE";
const mutedTextColor = "#C0BCB3";
const accentColor = "#F6C15A";

export default function Auth() {
  const { t } = useTranslation();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user, signIn, signUp } = useAuth();

  useEffect(() => {
    if (user) {
      Keyboard.dismiss();
      router.replace("/onboarding");
    }
  }, [user]);

  async function handleAuth() {
    if (!email || !password) {
      Alert.alert(t("auth.error"), t("auth.pleaseFillInAllFields"));
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) Alert.alert(t("auth.loginError"), error.message);
      } else {
        const { error } = await signUp(email, password);
        if (error) {
          Alert.alert(t("auth.signUpError"), error.message);
        } else {
          Alert.alert(t("auth.success"), t("auth.signupSuccessful"));
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.form}>
          <Text accessibilityRole="header" style={styles.title}>
            {isLogin ? t("auth.welcomeBack") : t("auth.createAnAccount")}
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t("auth.email")}</Text>
            <TextInput
              accessibilityLabel={t("auth.email")}
              style={[styles.field, styles.inputText]}
              placeholder={t("auth.enterYourEmail")}
              placeholderTextColor={mutedTextColor}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              keyboardAppearance="dark"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t("auth.password")}</Text>
            <View style={[styles.field, styles.passwordWrapper]}>
              <TextInput
                accessibilityLabel={t("auth.password")}
                style={[styles.inputText, styles.passwordInput]}
                placeholder={t("auth.enterYourPassword")}
                placeholderTextColor={mutedTextColor}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                keyboardAppearance="dark"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.7}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? "eye" : "eye-off"}
                  size={21}
                  color={mutedTextColor}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.buttonText}>
                {isLogin ? t("auth.signIn") : t("auth.signUp")}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchButton}
            onPress={() => setIsLogin(!isLogin)}
            activeOpacity={0.7}
          >
            <Text style={styles.switchText}>
              {isLogin ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
              <Text style={styles.switchBold}>
                {isLogin ? t("auth.signUp") : t("auth.signIn")}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  title: {
    color: textColor,
    fontSize: 28,
    fontWeight: "700",
  },
  form: {
    width: "100%",
    maxWidth: 440,
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: textColor,
    fontSize: 15,
    fontWeight: "600",
  },
  field: {
    minHeight: 54,
    backgroundColor: "#2B2A28",
    borderColor: "#7D776E",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  inputText: {
    color: textColor,
    paddingVertical: 12,
    fontSize: 16,
  },
  passwordWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 4,
  },
  passwordInput: {
    flex: 1,
  },
  eyeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    backgroundColor: accentColor,
    minHeight: 54,
    borderRadius: 30,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#000",
  },
  switchButton: {
    alignItems: "center",
    paddingVertical: 6,
  },
  switchText: {
    color: mutedTextColor,
    fontSize: 15,
    textAlign: "center",
  },
  switchBold: {
    color: accentColor,
    fontWeight: "bold",
  },
});

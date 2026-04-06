type ValidationResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      errorCode: string;
    };

type SignInCredentials = {
  email: string;
  password: string;
};

type SignUpCredentials = SignInCredentials & {
  fullName: string;
  crm?: string;
  role: "patient" | "doctor";
  specialty?: string;
  whatsapp?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readTextField(formData: FormData, fieldName: string) {
  const value = formData.get(fieldName);
  return typeof value === "string" ? value.trim() : "";
}

function isPasswordValid(password: string) {
  return password.length >= 8;
}

export function parseSignInCredentials(
  formData: FormData,
): ValidationResult<SignInCredentials> {
  const email = readTextField(formData, "email").toLowerCase();
  const password = readTextField(formData, "password");

  if (!emailPattern.test(email)) {
    return {
      success: false,
      errorCode: "invalid-email",
    };
  }

  if (!isPasswordValid(password)) {
    return {
      success: false,
      errorCode: "invalid-password",
    };
  }

  return {
    success: true,
    data: {
      email,
      password,
    },
  };
}

export function parseSignUpCredentials(
  formData: FormData,
): ValidationResult<SignUpCredentials> {
  const fullName = readTextField(formData, "fullName");
  const roleValue = readTextField(formData, "role");
  const whatsapp = readTextField(formData, "whatsapp");
  const specialty = readTextField(formData, "specialty");
  const crm = readTextField(formData, "crm");
  const signInCredentials = parseSignInCredentials(formData);

  if (!signInCredentials.success) {
    return signInCredentials;
  }

  if (fullName.length < 3) {
    return {
      success: false,
      errorCode: "invalid-name",
    };
  }

  if (roleValue !== "patient" && roleValue !== "doctor") {
    return {
      success: false,
      errorCode: "invalid-role",
    };
  }

  return {
    success: true,
    data: {
      ...signInCredentials.data,
      crm: crm || undefined,
      fullName,
      role: roleValue,
      specialty: specialty || undefined,
      whatsapp: whatsapp || undefined,
    },
  };
}

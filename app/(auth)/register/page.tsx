import type { Metadata } from "next";
import { CredentialsForm } from "@/components/credentials-form";

export const metadata: Metadata = { title: "Înregistrare" };

export default function RegisterPage() {
  return <CredentialsForm mode="register" />;
}

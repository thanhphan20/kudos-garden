import Link from "next/link";
import { Panel } from "@/components/ui";
import { LoginForm } from "@/features/admin/LoginForm";
import styles from "./login.module.css";

export default function AdminLogin() {
  return (
    <main className={styles.screen}>
      <Panel className={styles.card}>
        <header className={styles.header}>
          <p className={`${styles.brand} font-heading`}>Kudos Garden</p>
          <h1 className={`${styles.title} font-heading`}>Admin sign in</h1>
          <p className={styles.description}>
            For garden owners and admins. Visitors don&apos;t need an account.
          </p>
        </header>
        <LoginForm />
        <Link className={styles.backLink} href="/">
          <span aria-hidden="true">←</span> Back to the garden
        </Link>
      </Panel>
    </main>
  );
}

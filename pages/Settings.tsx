import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
import { Moon, Sun, LogOut } from "lucide-react";
export default function SettingsPage({
  act,
  admin,
  open,
  user,
  theme,
  dark,
}: PageContext) {
  return (
    <section>
      <h3>
        {user.name} · {user.role}
      </h3>
      <div className="bar">
        <button onClick={() => act("health")}>Health check</button>
        <button onClick={() => theme(!dark)}>
          {dark ? <Sun /> : <Moon />}Theme
        </button>
        {admin && (
          <>
            <button onClick={() => open("New receptionist")}>
              Add receptionist
            </button>
            <button onClick={() => act("backup")}>Backup</button>
            <button onClick={() => open("Restore backup")}>Restore</button>
          </>
        )}
        <button onClick={() => act("logout")}>
          <LogOut />
          Sign out
        </button>
      </div>
      <p>Ctrl + K opens attendance · Esc closes a dialog</p>
    </section>
  );
}

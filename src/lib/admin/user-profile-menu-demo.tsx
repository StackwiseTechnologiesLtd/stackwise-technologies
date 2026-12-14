"use client";

import { UserProfileMenu } from "@/components/stackwise/UserProfileMenu";
import { userAvatarUrl } from "@/lib/avatars/oddfolk";
import { useToast } from "@/components/ToastProvider";
import { useState } from "react";

export function UserProfileMenuDemo() {
  const toast = useToast();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  return (
    <UserProfileMenu
      name="Sam Carter"
      avatarSrc={userAvatarUrl({ name: "Sam Carter", gender: "masculine", size: 80 })}
      theme={theme}
      activeItemId="preferences"
      onThemeChange={setTheme}
      onItemSelect={(id) => {
        if (id === "logout") toast.toast("Logged out — demo only");
        else toast.toast(`Selected ${id}`);
      }}
      className="mx-auto shadow-none"
    />
  );
}
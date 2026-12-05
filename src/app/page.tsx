
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Dashboard from "@/components/dashboard";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !session) {
        router.replace("/login");
      } else {
        setAuthorized(true);
      }
    }

    void checkSession();

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) {
          router.replace("/login");
        } else if (mounted) {
          setAuthorized(true);
        }
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking authentication...
      </div>
    );
  }

  return <Dashboard />;
}

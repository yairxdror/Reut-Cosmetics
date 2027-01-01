import type { Metadata } from "next";
import { Suspense } from "react";
import AdminDashboard from "@/components/AdminDashboard";
import Spinner from "@/components/Spinner";

export const metadata: Metadata = { title: "אזור ניהול · Admin" };

// The dashboard reads the open tab from the address, which a prerendered page
// doesn't have; until the browser does, show the dashboard's own loading state.
export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-status">
          <Spinner />
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}

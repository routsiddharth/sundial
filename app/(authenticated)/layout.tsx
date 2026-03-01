import BottomNavWrapper from "@/components/BottomNavWrapper";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen pb-20">
      {children}
      <BottomNavWrapper />
    </div>
  );
}

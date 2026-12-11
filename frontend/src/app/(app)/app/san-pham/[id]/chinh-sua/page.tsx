import { OfferingForm } from "@/components/offerings/OfferingForm";

export const metadata = { title: "Chỉnh sửa sản phẩm" };

export default async function EditOfferingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OfferingForm id={id} />;
}

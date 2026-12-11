import { CrmForm } from "@/components/crm/CrmForm";
export const metadata = { title: "Chỉnh sửa khách hàng" };
export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CrmForm kind="customer" id={id} />; }

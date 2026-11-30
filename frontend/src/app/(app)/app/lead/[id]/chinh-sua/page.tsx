import { CrmForm } from "@/components/crm/CrmForm";
export const metadata = { title: "Chỉnh sửa Lead" };
export default async function EditLeadPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CrmForm kind="lead" id={id} />; }

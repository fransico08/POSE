import { ShieldExclamationIcon } from "@heroicons/react/24/outline";
import { ButtonLink } from "@/components/ui/Button";
export const metadata = { title: "Không có quyền truy cập" };
export default function ForbiddenPage() {
  return (
    <section className="status-content">
      <ShieldExclamationIcon aria-hidden="true" />
      <p className="eyebrow">Lỗi 403</p>
      <h1>Không có quyền truy cập</h1>
      <p>Bạn chưa được cấp quyền sử dụng chức năng này. Liên hệ quản trị viên nếu cần hỗ trợ.</p>
      <ButtonLink variant="primary" shape="pill" arrow href="/app">Về Tổng quan</ButtonLink>
    </section>
  );
}

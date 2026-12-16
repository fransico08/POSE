import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SparklesIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { Button, ButtonLink, IconButton } from "@/components/ui/Button";

describe("UI-03 unified Button system", () => {
  it("renders all 6 variants, sizes, pill shape and arrow icon", () => {
    render(
      <div>
        <Button variant="primary" shape="pill" arrow>Thêm khách hàng</Button>
        <Button variant="secondary" size="sm">Chỉnh sửa</Button>
        <Button variant="ghost">Quay lại</Button>
        <Button variant="danger" size="lg">Thu hồi</Button>
        <Button variant="ai" shape="pill" leadingIcon={<SparklesIcon className="button-icon" aria-hidden="true" />}>
          Tóm tắt hồ sơ
        </Button>
        <Button variant="on-dark" shape="pill">Thu gọn</Button>
      </div>
    );

    expect(screen.getByRole("button", { name: "Thêm khách hàng" })).toHaveClass("button", "button-primary", "button-pill");
    expect(screen.getByRole("button", { name: "Chỉnh sửa" })).toHaveClass("button", "button-secondary", "button-sm");
    expect(screen.getByRole("button", { name: "Quay lại" })).toHaveClass("button", "button-ghost");
    expect(screen.getByRole("button", { name: "Thu hồi" })).toHaveClass("button", "button-danger", "button-lg");
    expect(screen.getByRole("button", { name: "Tóm tắt hồ sơ" })).toHaveClass("button", "button-ai", "button-pill");
    expect(screen.getByRole("button", { name: "Thu gọn" })).toHaveClass("button", "button-on-dark", "button-pill");
  });

  it("keeps visible label alongside spinner in busy state and sets aria-busy", () => {
    const { container } = render(
      <Button busy busyLabel="Đang lưu…">Lưu thay đổi</Button>
    );
    const btn = screen.getByRole("button", { name: "Đang lưu…" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".button-spinner")).not.toBeNull();
  });

  it("distinguishes disabled from busy without aria-busy", () => {
    render(<Button disabled>Trước</Button>);
    const btn = screen.getByRole("button", { name: "Trước" });
    expect(btn).toBeDisabled();
    expect(btn).not.toHaveAttribute("aria-busy");
  });

  it("renders ButtonLink and IconButton with accessible names", () => {
    render(
      <div>
        <ButtonLink variant="primary" shape="pill" arrow href="/app/lead/them">Thêm Lead</ButtonLink>
        <IconButton variant="on-dark" aria-label="Đóng điều hướng">
          <XMarkIcon aria-hidden="true" />
        </IconButton>
      </div>
    );

    const link = screen.getByRole("link", { name: "Thêm Lead" });
    expect(link).toHaveAttribute("href", "/app/lead/them");
    expect(link).toHaveClass("button", "button-primary", "button-pill");

    const iconBtn = screen.getByRole("button", { name: "Đóng điều hướng" });
    expect(iconBtn).toHaveClass("icon-button", "button-on-dark");
  });
});

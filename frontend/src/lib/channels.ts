const labels: Record<string, string> = {
  PHONE: "Điện thoại", EMAIL: "Email", ZALO: "Zalo", TELEGRAM: "Telegram", ZALO_SIM: "Zalo mô phỏng",
  MESSENGER: "Messenger", IN_PERSON: "Trực tiếp", CRM: "CRM", SYSTEM: "Hệ thống",
};
export function channelLabel(channel: string): string { return labels[channel] ?? channel; }

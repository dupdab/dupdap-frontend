import { STATUS_COLORS, DEFAULT_STATUS_COLOR } from "../utils";
import { PaymentStatus, SettlementStatus } from "../types";

describe("STATUS_COLORS", () => {
  it("has a color entry for every PaymentStatus value", () => {
    const missing = Object.values(PaymentStatus).filter(
      (status) => !(status in STATUS_COLORS)
    );
    expect(missing).toEqual([]);
  });

  it("has a color entry for every SettlementStatus value", () => {
    const missing = Object.values(SettlementStatus).filter(
      (status) => !(status in STATUS_COLORS)
    );
    expect(missing).toEqual([]);
  });

  it("does not resolve any known status to the default color unexpectedly", () => {
    const knownStatuses = [
      ...Object.values(PaymentStatus),
      ...Object.values(SettlementStatus),
    ];

    const fallingBack = knownStatuses.filter(
      (status) => STATUS_COLORS[status] === DEFAULT_STATUS_COLOR
    );

    expect(fallingBack).toEqual([]);
  });

  it("distinguishes PENDING and EXPIRED payment colors", () => {
    expect(STATUS_COLORS[PaymentStatus.PENDING]).not.toBe(
      STATUS_COLORS[PaymentStatus.EXPIRED]
    );
  });

  it("uses yellow for PENDING, grey for EXPIRED, blue for CONFIRMED, green for SETTLED", () => {
    expect(STATUS_COLORS[PaymentStatus.PENDING]).toMatch(/yellow/i);
    expect(STATUS_COLORS[PaymentStatus.EXPIRED]).toMatch(/gray|grey/i);
    expect(STATUS_COLORS[PaymentStatus.CONFIRMED]).toMatch(/blue/i);
    expect(STATUS_COLORS[PaymentStatus.SETTLED]).toMatch(/green/i);
  });
});

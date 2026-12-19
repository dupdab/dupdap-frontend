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

describe("Zustand store middleware", () => {
  const STORAGE_KEY = "payment-store";

  beforeEach(() => {
    localStorage.clear();
    jest.resetModules();
  });

  it("persists state to localStorage via persist middleware", () => {
    const { useStore } = require("../store");
    useStore.setState({ selectedStatus: PaymentStatus.PENDING });

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string);
    expect(parsed.state.selectedStatus).toBe(PaymentStatus.PENDING);
  });

  it("does not break the store when devtools middleware is active in tests", () => {
    const { useStore } = require("../store");
    expect(() => {
      useStore.setState({ selectedStatus: PaymentStatus.CONFIRMED });
    }).not.toThrow();
    expect(useStore.getState().selectedStatus).toBe(PaymentStatus.CONFIRMED);
  });

  it("rehydrates correctly with partial stored state", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { selectedStatus: PaymentStatus.SETTLED }, version: 0 })
    );

    const { useStore } = require("../store");
    const state = useStore.getState();

    expect(state.selectedStatus).toBe(PaymentStatus.SETTLED);
    expect(state).toHaveProperty("selectedStatus");
  });
});

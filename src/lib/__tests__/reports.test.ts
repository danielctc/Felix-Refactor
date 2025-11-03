import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createReport,
  fetchDashboardBySlug,
  fetchRecentReports,
  logAnalyticsEvent,
} from "../reports";

type QueryResponse<T> = { data: T; error: Error | null };

type QueryFactory = <T>(response: QueryResponse<T>) => any;

const mockFrom = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: mockFrom,
  },
}));

const createSelectableQuery: QueryFactory = (response) => {
  const query: any = Promise.resolve(response);
  query.select = vi.fn().mockReturnValue(query);
  query.order = vi.fn().mockReturnValue(query);
  query.limit = vi.fn().mockReturnValue(query);
  query.eq = vi.fn().mockReturnValue(query);
  query.or = vi.fn().mockReturnValue(query);
  query.is = vi.fn().mockReturnValue(query);
  query.then = (onFulfilled: any, onRejected: any) =>
    Promise.resolve(response).then(onFulfilled, onRejected);
  return query;
};

const createMaybeSingleQuery: QueryFactory = (response) => {
  const query: any = {};
  query.select = vi.fn().mockReturnValue(query);
  query.eq = vi.fn().mockReturnValue(query);
  query.insert = vi.fn().mockReturnValue(query);
  query.upsert = vi.fn().mockReturnValue(query);
  query.maybeSingle = vi.fn(() => Promise.resolve(response));
  return query;
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("fetchRecentReports", () => {
  it("returns data when the query succeeds", async () => {
    const records = [{ id: "1" }, { id: "2" }];
    const query = createSelectableQuery({ data: records, error: null });
    mockFrom.mockReturnValueOnce(query);

    const result = await fetchRecentReports("tenant-123", 5);

    expect(mockFrom).toHaveBeenCalledWith("report");
    expect(query.limit).toHaveBeenCalledWith(5);
    expect(query.eq).toHaveBeenCalledWith("tenant_id", "tenant-123");
    expect(result).toEqual(records);
  });

  it("throws when supabase returns an error", async () => {
    const error = new Error("boom");
    mockFrom.mockReturnValueOnce(createSelectableQuery({ data: null, error }));

    await expect(fetchRecentReports()).rejects.toThrow(error);
  });
});

describe("fetchDashboardBySlug", () => {
  it("returns the dashboard when found", async () => {
    const dashboard = { slug: "example" };
    mockFrom.mockReturnValueOnce(
      createMaybeSingleQuery({ data: dashboard, error: null }),
    );

    const result = await fetchDashboardBySlug("example");

    expect(mockFrom).toHaveBeenCalledWith("dashboard");
    expect(result).toEqual(dashboard);
  });

  it("throws when fetching the dashboard fails", async () => {
    const error = new Error("not found");
    mockFrom.mockReturnValueOnce(createMaybeSingleQuery({ data: null, error }));

    await expect(fetchDashboardBySlug("missing"))
      .rejects.toThrow(error);
  });
});

describe("createReport", () => {
  it("returns the inserted report", async () => {
    const payload = { slug: "created" } as any;
    const response = { data: { ...payload, id: "1" }, error: null };
    const query = createMaybeSingleQuery(response);
    mockFrom.mockReturnValueOnce(query);

    const result = await createReport(payload);

    expect(mockFrom).toHaveBeenCalledWith("report");
    expect(query.upsert).toHaveBeenCalledWith(payload, { onConflict: "slug" });
    expect(query.select).toHaveBeenCalled();
    expect(result).toEqual(response.data);
  });

  it("throws when insert fails", async () => {
    const error = new Error("insert failed");
    const query = createMaybeSingleQuery({ data: null, error });
    mockFrom.mockReturnValueOnce(query);

    await expect(createReport({ slug: "bad" } as any)).rejects.toThrow(error);
    expect(query.upsert).toHaveBeenCalled();
  });
});

describe("logAnalyticsEvent", () => {
  it("resolves when insertion succeeds", async () => {
    const insert = vi.fn(() => Promise.resolve({ error: null }));
    mockFrom.mockReturnValueOnce({ insert });

    await expect(logAnalyticsEvent({ event: "view" } as any)).resolves.toBeUndefined();
    expect(mockFrom).toHaveBeenCalledWith("analytics_event");
    expect(insert).toHaveBeenCalledWith({ event: "view" });
  });

  it("throws when insertion fails", async () => {
    const error = new Error("insert failed");
    const insert = vi.fn(() => Promise.resolve({ error }));
    mockFrom.mockReturnValueOnce({ insert });

    await expect(logAnalyticsEvent({ event: "fail" } as any)).rejects.toThrow(error);
  });
});

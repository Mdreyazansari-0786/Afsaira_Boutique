import "server-only";
import { measures, type MeasureId, type MeasureValues } from "@/lib/enquiry/measurements";
import { units, type Unit } from "@/lib/enquiry/options";
import { database } from "./services";

/**
 * Measurements that customers and staff wrote down until 28 December 2026. The
 * website no longer asks for them or adds any. The records stay until the owner
 * decides otherwise (docs/DATA-MODEL.md), and go when a person asks us to delete
 * their information.
 */
export const measurementRecords = () => database().collection("measurements");

export const inWords = (values: MeasureValues, unit: Unit) =>
  (Object.entries(values) as [MeasureId, number][]).map(([id, value]) => [measures[id]?.label ?? id, `${value} ${(units[unit] ?? "").toLowerCase()}`] as const);

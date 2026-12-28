/* A prepared desk only suggests a job. It can't name anybody, reserve a seat, sign or submit. CC0. */
import { JOBS, FALLBACK } from "./copied/jobs.js";
export const jobs = [...JOBS, FALLBACK];
export function deskPath(job) {
  if (!jobs.includes(job)) throw Error("unknown-job");
  return "/open/#desk=" + encodeURIComponent(job);
}
export function suggestedJob(hash) {
  if (typeof hash !== "string" || hash.length > 80 || !hash.startsWith("#desk=")) return "";
  const params = new URLSearchParams(hash.slice(1));
  const job = params.get("desk");
  return [...params].length === 1 && jobs.includes(job) ? job : "";
}
export function restorePath(job) {
  return "/kit/passport/#restore" + (jobs.includes(job) ? "=" + encodeURIComponent(job) : "");
}

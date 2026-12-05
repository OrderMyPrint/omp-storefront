/** Re-mounts on every navigation, so each new page fades in (docs/approvals/motion-approval.md). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="omp-page">{children}</div>;
}

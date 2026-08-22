export default function DataTable({ columns, rows, dense = false }) {
  return (
    <div className="overflow-x-auto border border-border rounded-lg">
      <table className="w-full text-[13px] min-w-max">
        <thead>
          <tr className="bg-surface-alt border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                className="text-left font-semibold text-ink-500 uppercase tracking-wide text-[10.5px] px-4 py-2.5 whitespace-nowrap"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-ink-400 text-[13px]">
                No records to display.
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr key={row.__key ?? i} className={`border-b border-border last:border-0 ${dense ? "" : "hover:bg-surface/60"}`}>
              {columns.map((col) => (
                <td key={col.key} className={`px-4 whitespace-nowrap text-ink-700 ${dense ? "py-1.5" : "py-2.5"}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

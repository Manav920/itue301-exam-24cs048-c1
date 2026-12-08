// Clearly marks a section that shows TEMPORARY sample data or a placeholder,
// so it is never mistaken for real application data.
function SampleDataNotice({ children }) {
  return (
    <p className="sample-data-notice" role="note">
      <strong>Sample data / placeholder:</strong> {children}
    </p>
  );
}

export default SampleDataNotice;

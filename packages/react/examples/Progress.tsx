import { Progress } from '@signal/react';

export default function Example() {
  return (
    <>
      <Progress label="Reading the archive" value={18} max={24} />
      <Progress label="Waiting for West 03" value={null} missing="Not known" />
    </>
  );
}

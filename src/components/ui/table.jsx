import {
  Table as BaseTable,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  DataTable,
  TableSkeletonRows,
  TableEmptyRow,
} from "./DataTable";

function Table(props) {
  return <BaseTable wrap {...props} />;
}

export {
  DataTable,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableSkeletonRows,
  TableEmptyRow,
};

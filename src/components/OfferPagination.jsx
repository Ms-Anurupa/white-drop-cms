import TablePagination from "./ui/TablePagination";

const OfferPagination = ({ pagination, page, limit, setPage, setLimit }) => {
  const {
    totalOffers = 0,
    totalPages = 1,
    hasNextPage = false,
    hasPreviousPage = false,
  } = pagination || {};

  return (
    <TablePagination
      page={page}
      totalPages={Math.max(1, totalPages)}
      totalItems={totalOffers}
      pageSize={limit}
      pageSizeOptions={[5, 10, 20, 50]}
      hasPrevPage={hasPreviousPage}
      hasNextPage={hasNextPage}
      itemLabel="offers"
      onPageChange={(nextPage) => setPage(nextPage)}
      onPageSizeChange={(nextLimit) => {
        setLimit(nextLimit);
        setPage(1);
      }}
    />
  );
};

export default OfferPagination;

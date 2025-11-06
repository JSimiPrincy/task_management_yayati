const getPagination = (query) => {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;
    return { page, limit, skip };
};

const buildPaginationResponse = (totalItems, page, limit) => {
    const totalPages = Math.ceil(totalItems / limit);
    return {
        total_items: totalItems,
        current_page: page,
        page_size: limit,
        total_pages: totalPages,
        has_next_page: page < totalPages,
        has_prev_page: page > 1,
    };
};

module.exports = { getPagination, buildPaginationResponse };
import { baseApi } from '../../app/api';
import type { FollowedListingDTO, ListingDetailDTO, ListingsQuery, ListingsResponse, StateMaloi } from '../../types';

interface MutationResult {
  success: boolean;
}

interface BulkResult {
  success: boolean;
  updated: number;
}

export const listingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getListings: builder.query<ListingsResponse, ListingsQuery>({
      query: (params) => ({ url: 'listings', params }),
      providesTags: ['Listings'],
    }),
    getFollowedListings: builder.query<FollowedListingDTO[], void>({
      query: () => ({ url: 'listings/followed' }),
      providesTags: ['Listings'],
    }),
    getListingById: builder.query<ListingDetailDTO, number>({
      query: (id) => ({ url: `listings/${id}` }),
      // Refetch after state/note mutations so a reopened modal isn't stale.
      providesTags: ['Listings'],
    }),
    updateState: builder.mutation<
      MutationResult,
      { id: number; stateMaloi: StateMaloi; followed?: boolean }
    >({
      query: ({ id, stateMaloi, followed }) => ({
        url: `listings/${id}/state`,
        method: 'PATCH',
        body: { stateMaloi, followed },
      }),
      invalidatesTags: ['Listings'],
    }),
    updateDescription: builder.mutation<MutationResult, { id: number; description: string }>({
      query: ({ id, description }) => ({
        url: `listings/${id}/description`,
        method: 'PATCH',
        body: { description },
      }),
      invalidatesTags: ['Listings'],
    }),
    bulkUpdateState: builder.mutation<BulkResult, { ids: number[]; stateMaloi: StateMaloi }>({
      query: ({ ids, stateMaloi }) => ({
        url: 'listings/bulk-state',
        method: 'POST',
        body: { ids, stateMaloi },
      }),
      invalidatesTags: ['Listings'],
    }),
  }),
});

export const {
  useGetListingsQuery,
  useGetFollowedListingsQuery,
  useGetListingByIdQuery,
  useUpdateStateMutation,
  useUpdateDescriptionMutation,
  useBulkUpdateStateMutation,
} = listingsApi;

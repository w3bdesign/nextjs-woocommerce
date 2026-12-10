import { gql, type TypedDocumentNode } from '@apollo/client';

import type { IFormattedCartProps, IUpdateCartVariables } from '@/types/graphql';
import { CART_FIELDS } from '@/utils/gql/GQL_QUERIES';

export const LOGIN_USER = gql`
  mutation Login($username: String!, $password: String!) {
    loginWithCookies(input: { login: $username, password: $password }) {
      status
      clientMutationId
    }
  }
`;

export const ADD_TO_CART = gql`
  mutation ($input: AddToCartInput!) {
    addToCart(input: $input) {
      cartItem {
        key
        product {
          node {
            id
            databaseId
            name
            description
            type
            onSale
            slug
            averageRating
            reviewCount
            image {
              id
              sourceUrl
              altText
            }
            galleryImages {
              nodes {
                id
                sourceUrl
                altText
              }
            }
          }
        }
        variation {
          node {
            id
            databaseId
            name
            description
            type
            onSale
            price
            regularPrice
            salePrice
            image {
              id
              sourceUrl
              altText
            }
            attributes {
              nodes {
                id
                attributeId
                name
                value
              }
            }
          }
        }
        quantity
        total
        subtotal
        subtotalTax
      }
    }
  }
`;

export const CHECKOUT_MUTATION = gql`
  mutation CHECKOUT_MUTATION($input: CheckoutInput!) {
    checkout(input: $input) {
      result
      redirect
    }
  }
`;

/**
 * Returns the whole updated cart. Because Cart is a cache singleton, Apollo writes
 * it over the cached GET_CART result, so no refetch is needed.
 */
export const UPDATE_CART: TypedDocumentNode<
  { updateItemQuantities: IFormattedCartProps | null },
  IUpdateCartVariables
> = gql`
  mutation UPDATE_CART($input: UpdateItemQuantitiesInput!) {
    updateItemQuantities(input: $input) {
      cart {
        ...CartFields
      }
    }
  }
  ${CART_FIELDS}
`;

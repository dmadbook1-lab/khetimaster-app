import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import i18n from 'i18next';

import {
  addToAgriCartApi,
  clearAgriCartApi,
  getAgriCartApi,
  placeAgriOrderApi,
  removeAgriCartItemApi,
  updateAgriCartItemApi,
} from '../../api/agriApi';

export const agriError = (error, fallbackKey = 'agriShop.somethingWrong') =>
  error?.response?.data?.message || i18n.t(fallbackKey);

const thunk = (type, run, fallbackKey) =>
  createAsyncThunk(`agriCart/${type}`, async (arg, thunkApi) => {
    try {
      return await run(arg, thunkApi);
    } catch (error) {
      return thunkApi.rejectWithValue(agriError(error, fallbackKey));
    }
  });

export const fetchAgriCart = thunk('fetch', () => getAgriCartApi());
export const addToAgriCart = thunk('add', payload => addToAgriCartApi(payload));
export const updateAgriCartItem = thunk('update', ({ itemId, quantity }) =>
  updateAgriCartItemApi(itemId, quantity),
);
export const removeAgriCartItem = thunk('remove', itemId =>
  removeAgriCartItemApi(itemId),
);
export const clearAgriCart = thunk('clear', () => clearAgriCartApi());

/*
 * The cart view caps quantities at the stock left, but checkout uses the
 * saved quantity: save the capped ones first, then order.
 */
export const placeAgriOrder = thunk('placeOrder', async (address, { getState }) => {
  const adjusted = getState().agriCart.cart.items.filter(i => i.quantityAdjusted);

  for (const item of adjusted) {
    await updateAgriCartItemApi(item._id, item.quantity);
  }

  return placeAgriOrderApi(address);
});

const emptyCart = {
  items: [],
  unavailableItems: [],
  totalItems: 0,
  mrpTotal: 0,
  savings: 0,
  subtotal: 0,
  deliveryFee: 0,
  total: 0,
  shipments: 0,
  freeDeliveryThreshold: 0,
};

const initialState = {
  cart: emptyCart,
  loaded: false,
  loading: false,
  error: null,
  placing: false,
  // the cart line being changed, or the pack size being added
  busyId: null,
};

const store = (state, action) => {
  state.cart = { ...emptyCart, ...(action.payload?.data || {}) };
  state.loaded = true;
  state.error = null;
};

const agriCartSlice = createSlice({
  name: 'agriCart',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAgriCart.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAgriCart.fulfilled, (state, action) => {
        state.loading = false;
        store(state, action);
      })
      .addCase(fetchAgriCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(placeAgriOrder.pending, state => {
        state.placing = true;
      })
      .addCase(placeAgriOrder.fulfilled, state => {
        state.placing = false;
        state.cart = emptyCart;
      })
      .addCase(placeAgriOrder.rejected, state => {
        state.placing = false;
      });

    for (const [action, idOf] of [
      [addToAgriCart, arg => arg.variantId],
      [updateAgriCartItem, arg => arg.itemId],
      [removeAgriCartItem, arg => arg],
      [clearAgriCart, () => 'all'],
    ]) {
      builder
        .addCase(action.pending, (state, { meta }) => {
          state.busyId = idOf(meta.arg);
        })
        .addCase(action.fulfilled, (state, payload) => {
          state.busyId = null;
          store(state, payload);
        })
        .addCase(action.rejected, state => {
          state.busyId = null;
        });
    }

    // another farmer may sign in on this phone
    builder.addMatcher(
      action =>
        action.type === 'auth/logout/fulfilled' ||
        action.type === 'auth/logout/rejected',
      () => initialState,
    );
  },
});

export default agriCartSlice.reducer;

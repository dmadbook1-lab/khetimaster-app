import { normalizePhone } from '../../utils/dairyData';

const text = value => (value === null || value === undefined ? '' : String(value));

// form values from the saved seller, else from the user's own profile
export const initialSellerForm = (seller, user) => ({
  businessName: seller?.businessName || '',
  ownerName: seller?.ownerName || user?.fullName || '',
  phoneNumber: seller?.phoneNumber || user?.phoneNumber || '',
  sellerType: seller?.sellerType || 'farmer',
  description: seller?.description || '',
  milkSources: seller?.milkSources || [],
  fssaiNumber: seller?.fssaiNumber || '',
  photo: seller?.photo || '',
  location: {
    address: seller?.location?.address || '',
    village: seller ? seller.location?.village || '' : user?.village || '',
    taluka: seller ? seller.location?.taluka || '' : user?.taluka || '',
    district: seller?.location?.district || '',
    state: seller?.location?.state || '',
    pincode: seller?.location?.pincode || '',
  },
  pickupAvailable: seller ? seller.pickupAvailable : true,
  deliveryAvailable: Boolean(seller?.deliveryAvailable),
  deliveryAreas: seller?.deliveryAreas || '',
  deliveryFee: text(seller?.deliveryFee || ''),
  freeDeliveryAbove: text(seller?.freeDeliveryAbove ?? ''),
  minOrderAmount: text(seller?.minOrderAmount || ''),
});

export const buildSellerPayload = form => ({
  ...form,
  phoneNumber: normalizePhone(form.phoneNumber),
});

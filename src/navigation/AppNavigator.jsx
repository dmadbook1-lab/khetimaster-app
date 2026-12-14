import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/main/SplashScreen';
import OnboardingScreen from '../screens/main/OnboardingScreen';
import LanguageScreen from '../screens/main/LanguageScreen';
import LoginScreen from '../screens/login/LoginScreen';
import OtpScreen from '../screens/login/OtpScreen';
import HomeScreen from '../screens/main/HomeScreen';
import SidebarScreen from '../screens/main/SidebarScreen';
import ComingSoonScreen from '../screens/main/ComingSoonScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import BazaarScreen from '../screens/main/BazaarScreen';
import FarmDetailsScreen from '../screens/main/FarmDetailsScreen';
import MyFarmsScreen from '../screens/myfarm/MyFarmsScreen';
import FarmOverviewScreen from '../screens/myfarm/FarmOverviewScreen';
import SatelliteViewScreen from '../screens/myfarm/SatelliteViewScreen';
import AgriProductsScreen from '../screens/agriproducts/AgriProductsScreen';
import ProductDetailsScreen from '../screens/agriproducts/ProductDetailsScreen';
import CartScreen from '../screens/agriproducts/CartScreen';
import CheckoutScreen from '../screens/agriproducts/CheckoutScreen';
import OrderSuccessScreen from '../screens/agriproducts/OrderSuccessScreen';
import OrderDetailsScreen from '../screens/agriproducts/OrderDetailsScreen';
import AgriOrdersScreen from '../screens/agriproducts/AgriOrdersScreen';
import DroneServicesScreen from '../screens/drone/DroneServicesScreen';
import DroneServiceDetailsScreen from '../screens/drone/DroneServiceDetailsScreen';
import BookDroneServiceScreen from '../screens/drone/BookDroneServiceScreen';
import ConfirmDroneBookingScreen from '../screens/drone/ConfirmDroneBookingScreen';
import DroneBookingSuccessScreen from '../screens/drone/DroneBookingSuccessScreen';
import ProfileSetupScreen from '../screens/addfarm/ProfileSetupScreen';
import ProfileFarmScreen from '../screens/addfarm/ProfileFarmScreen';
import AddFarmDetailsScreen from '../screens/addfarm/FarmDetailsScreen';
import FarmMappingScreen from '../screens/addfarm/FarmMappingScreen';
import Mapscreen from '../screens/addfarm/MapYourFarmScreen';
import Farmsuccess from '../screens/addfarm/FarmSuccessScreen';
import WalkAroundScreen from '../screens/addfarm/WalkAroundScreen';
import WalkAroundTrackingScreen from '../screens/addfarm/WalkAroundTrackingScreen';
import ReviewFarmScreen from '../screens/addfarm/ReviewFarmBoundaryScreen';
import SmartFarmScreen from '../screens/addfarm/FarmSmartSuccessScreen';
import AIGuruScreen from '../screens/main/AIGuruScreen';
import AgricultureNewsScreen from '../screens/knowledge/AgricultureNewsScreen';
import ArticleDetailsScreen from '../screens/knowledge/ArticleDetailsScreen';
import DiseaseDetectionScreen from '../screens/disease-detection/DiseaseDetectionScreen';
import UploadCropPhotoScreen from '../screens/disease-detection/UploadCropPhotoScreen';
import AIDetectionScreen from '../screens/disease-detection/AIDetectionScreen';
import AIDiagnosisScreen from '../screens/disease-detection/AIDiagnosisScreen';
import DiseaseInformationScreen from '../screens/disease-detection/DiseaseInformationScreen';
import WeatherScreen from '../screens/weather/WeatherScreen';
import WeatherDayScreen from '../screens/weather/WeatherDayScreen';
import CommunityScreen from '../screens/community/CommunityScreen';
import ReelsScreen from '../screens/community/ReelsScreen';
import CreatePostScreen from '../screens/community/CreatePostScreen';
import CommunityProfileScreen from '../screens/community/CommunityProfileScreen';
import CommunityPostsScreen from '../screens/community/CommunityPostsScreen';
import PostViewerScreen from '../screens/community/PostViewerScreen';
import CommunityFollowsScreen from '../screens/community/CommunityFollowsScreen';
import CommunitySearchScreen from '../screens/community/CommunitySearchScreen';
import CommunityGroupScreen from '../screens/community/CommunityGroupScreen';
import CommunityGroupFormScreen from '../screens/community/CommunityGroupFormScreen';
import { COMMUNITY_ROUTES } from '../constants/communityRoutes';
import MandiHomeScreen from '../screens/mandi/MandiHomeScreen';
import CropPricesScreen from '../screens/mandi/CropPricesScreen';
import CompareCropsScreen from '../screens/mandi/CompareCropsScreen';
import { MANDI_ROUTES } from '../constants/mandiRoutes';
import SoilTestHomeScreen from '../screens/Soil/SoilTestHomeScreen';
import BookSoilTestScreen from '../screens/Soil/BookSoilTestScreen';
import SoilTestDetailScreen from '../screens/Soil/SoilTestDetailScreen';
import { SOIL_ROUTES } from '../constants/soilRoutes';
import GovernmentSchemesScreen from '../screens/gov/GovernmentSchemesScreen';
import LatestSchemesScreen from '../screens/gov/LatestSchemesScreen';
import SchemeDetailScreen from '../screens/gov/SchemeDetailScreen';
import EligibilityCheckScreen from '../screens/gov/EligibilityCheckScreen';
import MyApplicationsScreen from '../screens/gov/MyApplicationsScreen';
import DoctorHomeScreen from '../screens/Doctor/DoctorHomeScreen';
import DoctorListScreen from '../screens/Doctor/DoctorListScreen';
import DoctorProfileScreen from '../screens/Doctor/DoctorProfileScreen';
import BookConsultationScreen from '../screens/Doctor/BookConsultationScreen';
import ConsultationDetailsScreen from '../screens/Doctor/ConsultationDetailsScreen';
import MyConsultationsScreen from '../screens/Doctor/MyConsultationsScreen';
import DoctorRequestsScreen from '../screens/Doctor/DoctorRequestsScreen';
import DoctorDashboardScreen from '../screens/Doctor/DoctorDashboardScreen';
import DoctorProfileFormScreen from '../screens/Doctor/DoctorProfileFormScreen';
import { DOCTOR_ROUTES } from '../constants/doctorRoutes';
import WarehouseHomeScreen from '../screens/Warehouse/WarehouseHomeScreen';
import WarehouseDetailsScreen from '../screens/Warehouse/WarehouseDetailsScreen';
import { WAREHOUSE_ROUTES } from '../constants/warehouseRoutes';
import NurseryHomeScreen from '../screens/Nursery/NurseryHomeScreen';
import NurseryPlantDetailsScreen from '../screens/Nursery/NurseryPlantDetailsScreen';
import NurseryCartScreen from '../screens/Nursery/NurseryCartScreen';
import NurseryCheckoutScreen from '../screens/Nursery/NurseryCheckoutScreen';
import NurseryOrdersScreen from '../screens/Nursery/NurseryOrdersScreen';
import NurseryOrderDetailsScreen from '../screens/Nursery/NurseryOrderDetailsScreen';
import SellPlantScreen from '../screens/Nursery/SellPlantScreen';
import MyNurseryListingsScreen from '../screens/Nursery/MyNurseryListingsScreen';
import NurserySellerOrdersScreen from '../screens/Nursery/NurserySellerOrdersScreen';
import NurserySellerOrderDetailsScreen from '../screens/Nursery/NurserySellerOrderDetailsScreen';
import DairyHomeScreen from '../screens/Dairy/DairyHomeScreen';
import DairyProductDetailsScreen from '../screens/Dairy/DairyProductDetailsScreen';
import DairyShopScreen from '../screens/Dairy/DairyShopScreen';
import DairyCartScreen from '../screens/Dairy/DairyCartScreen';
import DairyCheckoutScreen from '../screens/Dairy/DairyCheckoutScreen';
import DairyOrdersScreen from '../screens/Dairy/DairyOrdersScreen';
import DairyOrderDetailsScreen from '../screens/Dairy/DairyOrderDetailsScreen';
import DairySellerRegisterScreen from '../screens/Dairy/DairySellerRegisterScreen';
import DairySellerDashboardScreen from '../screens/Dairy/DairySellerDashboardScreen';
import DairyProductFormScreen from '../screens/Dairy/DairyProductFormScreen';
import { DAIRY_ROUTES } from '../constants/dairyRoutes';
import MarketHomeScreen from '../screens/Market/MarketHomeScreen';
import MarketListingDetailsScreen from '../screens/Market/MarketListingDetailsScreen';
import MarketSellScreen from '../screens/Market/MarketSellScreen';
import MarketMyListingsScreen from '../screens/Market/MarketMyListingsScreen';
import MarketSavedScreen from '../screens/Market/MarketSavedScreen';
import MarketDealsScreen from '../screens/Market/MarketDealsScreen';
import MarketDealDetailsScreen from '../screens/Market/MarketDealDetailsScreen';
import MarketSellerProfileScreen from '../screens/Market/MarketSellerProfileScreen';
import { MARKET_ROUTES } from '../constants/marketRoutes';
import LabourHomeScreen from '../screens/Labour/LabourHomeScreen';
import LabourerDetailsScreen from '../screens/Labour/LabourerDetailsScreen';
import BookLabourScreen from '../screens/Labour/BookLabourScreen';
import LabourBookingDetailsScreen from '../screens/Labour/LabourBookingDetailsScreen';
import MyLabourBookingsScreen from '../screens/Labour/MyLabourBookingsScreen';
import LabourRequestsScreen from '../screens/Labour/LabourRequestsScreen';
import MyLabourProfileScreen from '../screens/Labour/MyLabourProfileScreen';
import LabourProfileFormScreen from '../screens/Labour/LabourProfileFormScreen';
import LabourListScreen from '../screens/Labour/LabourListScreen';
import { LABOUR_ROUTES } from '../constants/labourRoutes';
import MachineryHomeScreen from '../screens/Machinery/MachineryHomeScreen';
import MachineryDetailsScreen from '../screens/Machinery/MachineryDetailsScreen';
import BookMachineryScreen from '../screens/Machinery/BookMachineryScreen';
import MachineryBookingDetailsScreen from '../screens/Machinery/MachineryBookingDetailsScreen';
import MyMachineryBookingsScreen from '../screens/Machinery/MyMachineryBookingsScreen';
import MachineryRequestsScreen from '../screens/Machinery/MachineryRequestsScreen';
import MyMachineryScreen from '../screens/Machinery/MyMachineryScreen';
import MachineryFormScreen from '../screens/Machinery/MachineryFormScreen';
import { MACHINERY_ROUTES } from '../constants/machineryRoutes';
import DeliveryHomeScreen from '../screens/Delivery/DeliveryHomeScreen';
import DeliveryPartnerDetailsScreen from '../screens/Delivery/DeliveryPartnerDetailsScreen';
import BookDeliveryScreen from '../screens/Delivery/BookDeliveryScreen';
import DeliveryTripScreen from '../screens/Delivery/DeliveryTripScreen';
import MyDeliveriesScreen from '../screens/Delivery/MyDeliveriesScreen';
import DriverDashboardScreen from '../screens/Delivery/DriverDashboardScreen';
import DriverProfileFormScreen from '../screens/Delivery/DriverProfileFormScreen';
import { DELIVERY_ROUTES } from '../constants/deliveryRoutes';
const Stack = createNativeStackNavigator();
const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
  },
};
export default function AppNavigator() {
  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'ios_from_right',
          animationDuration: 180,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          contentStyle: {
            backgroundColor: '#FFFFFF',
          },
        }}
      >
        {/* Route names: Splash, Onboarding, language, Login, Otp */}
        <Stack.Screen
          name="Splash"
          component={SplashScreen}
          options={{
            animation: 'fade',
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen name="language" component={LanguageScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />

        {/* Route names: Home, MyFarms, AIGuru, AgricultureNews, ArticleDetails, Bazaar, Profile */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="MyFarms" component={MyFarmsScreen} />

        <Stack.Screen
          name="AIGuru"
          component={AIGuruScreen}
          options={{
            animation: 'slide_from_bottom',
            animationDuration: 280,
            gestureEnabled: true,
            fullScreenGestureEnabled: true,
          }}
        />

        <Stack.Screen
          name="AgricultureNews"
          component={AgricultureNewsScreen}
        />
        <Stack.Screen name="ArticleDetails" component={ArticleDetailsScreen} />

        <Stack.Screen name="Bazaar" component={BazaarScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="ComingSoon" component={ComingSoonScreen} />

        {/* Route name: Sidebar */}
        <Stack.Screen
          name="Sidebar"
          component={SidebarScreen}
          options={{
            animation: 'slide_from_left',
            animationDuration: 260,
            gestureEnabled: true,
            fullScreenGestureEnabled: true,
          }}
        />

        {/* Route names: FarmOverview, SatelliteView, FarmDetailsScreen, FarmDetails */}
        <Stack.Screen name="FarmOverview" component={FarmOverviewScreen} />
        <Stack.Screen name="SatelliteView" component={SatelliteViewScreen} />
        <Stack.Screen name="FarmDetailsScreen" component={FarmDetailsScreen} />
        <Stack.Screen name="FarmDetails" component={AddFarmDetailsScreen} />

        {/* Route names: AgriProducts, ProductDetails, Cart, Checkout, OrderSuccess, AgriOrders, OrderDetails */}
        <Stack.Screen name="AgriProducts" component={AgriProductsScreen} />
        <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />

        <Stack.Screen
          name="OrderSuccess"
          component={OrderSuccessScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen name="AgriOrders" component={AgriOrdersScreen} />
        <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />

        {/* Route names: ProfileSetup, ProfileFarm, FarmMappingScreen, Mapscreen, Farmsuccess, walkaroundscreen, WalkAroundTrackingScreen, ReviewFarmScreen, SmartFarmScreen */}
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="ProfileFarm" component={ProfileFarmScreen} />
        <Stack.Screen name="FarmMappingScreen" component={FarmMappingScreen} />
        <Stack.Screen name="Mapscreen" component={Mapscreen} />
        <Stack.Screen name="Farmsuccess" component={Farmsuccess} />

        {/* walkaround screen */}
        <Stack.Screen name="walkaroundscreen" component={WalkAroundScreen} />
        <Stack.Screen
          name="WalkAroundTrackingScreen"
          component={WalkAroundTrackingScreen}
        />
        <Stack.Screen name="ReviewFarmScreen" component={ReviewFarmScreen} />
        <Stack.Screen name="SmartFarmScreen" component={SmartFarmScreen} />

        {/* Route names: TractorBooking, MachineryDetails, MachineryBooking, MachineryBookingDetails, MachineryMyBookings, MachineryRequests, MachineryRentalProfile, MachineryForm */}
        <Stack.Screen
          name={MACHINERY_ROUTES.HOME}
          component={MachineryHomeScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.DETAILS}
          component={MachineryDetailsScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.BOOK}
          component={BookMachineryScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.BOOKING_DETAILS}
          component={MachineryBookingDetailsScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.MY_BOOKINGS}
          component={MyMachineryBookingsScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.REQUESTS}
          component={MachineryRequestsScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.MY_MACHINERY}
          component={MyMachineryScreen}
        />
        <Stack.Screen
          name={MACHINERY_ROUTES.FORM}
          component={MachineryFormScreen}
        />

        {/* Route names: DeliveryHome, DeliveryPartnerDetails, BookDelivery, DeliveryTrip, MyDeliveries, DeliveryDriverDashboard, DeliveryDriverForm */}
        <Stack.Screen
          name={DELIVERY_ROUTES.HOME}
          component={DeliveryHomeScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.PARTNER_DETAILS}
          component={DeliveryPartnerDetailsScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.BOOK}
          component={BookDeliveryScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.TRIP}
          component={DeliveryTripScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.MY_DELIVERIES}
          component={MyDeliveriesScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.DRIVER_DASHBOARD}
          component={DriverDashboardScreen}
        />
        <Stack.Screen
          name={DELIVERY_ROUTES.DRIVER_FORM}
          component={DriverProfileFormScreen}
        />

        {/* Route names: DiseaseDetection, UploadCropPhoto, AIDetection, AIDiagnosis, DiseaseInformation */}
        <Stack.Screen
          name="DiseaseDetection"
          component={DiseaseDetectionScreen}
        />
        <Stack.Screen
          name="UploadCropPhoto"
          component={UploadCropPhotoScreen}
        />

        <Stack.Screen
          name="AIDetection"
          component={AIDetectionScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="AIDiagnosis"
          component={AIDiagnosisScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="DiseaseInformation"
          component={DiseaseInformationScreen}
        />

        {/* Route names: Weather, WeatherDay */}
        <Stack.Screen name="Weather" component={WeatherScreen} />
        <Stack.Screen name="WeatherDay" component={WeatherDayScreen} />

        {/* Route names: Community */}
        <Stack.Screen name="Community" component={CommunityScreen} />

        {/* Route names: Reels, CommunityCreate, CommunityProfile, CommunityPosts, CommunityPostViewer, CommunityFollows, CommunitySearch */}
        <Stack.Screen
          name={COMMUNITY_ROUTES.REELS}
          component={ReelsScreen}
          options={{
            animation: 'fade',
            contentStyle: {
              backgroundColor: '#000000',
            },
          }}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.CREATE}
          component={CreatePostScreen}
          options={{
            animation: 'slide_from_bottom',
            animationDuration: 260,
          }}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.PROFILE}
          component={CommunityProfileScreen}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.POSTS}
          component={CommunityPostsScreen}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.VIEWER}
          component={PostViewerScreen}
          options={{
            animation: 'fade',
            contentStyle: {
              backgroundColor: '#000000',
            },
          }}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.FOLLOWS}
          component={CommunityFollowsScreen}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.SEARCH}
          component={CommunitySearchScreen}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.GROUP}
          component={CommunityGroupScreen}
        />
        <Stack.Screen
          name={COMMUNITY_ROUTES.GROUP_FORM}
          component={CommunityGroupFormScreen}
        />

        {/* Route names: MandiHome, CommodityDetail (crop prices), MandiCompare */}
        <Stack.Screen name={MANDI_ROUTES.HOME} component={MandiHomeScreen} />
        <Stack.Screen name={MANDI_ROUTES.CROP} component={CropPricesScreen} />
        <Stack.Screen
          name={MANDI_ROUTES.COMPARE}
          component={CompareCropsScreen}
        />

        {/* Route names: GovernmentSchemes, LatestSchemes, DoctorMain, Doctors, DoctorDetails, DoctorConsultation, DoctorConsultationDetails, MyConsultations, DoctorRequests, MyDoctorProfile, DoctorRegistration (+ aliases DoctorRequestDetails, DoctorEditProfile) */}
        <Stack.Screen
          name="GovernmentSchemes"
          component={GovernmentSchemesScreen}
        />
        <Stack.Screen name={SOIL_ROUTES.HOME} component={SoilTestHomeScreen} />
        <Stack.Screen name={SOIL_ROUTES.BOOK} component={BookSoilTestScreen} />
        <Stack.Screen
          name={SOIL_ROUTES.DETAILS}
          component={SoilTestDetailScreen}
        />
        <Stack.Screen name="LatestSchemes" component={LatestSchemesScreen} />
        <Stack.Screen name="SchemeDetail" component={SchemeDetailScreen} />
        <Stack.Screen
          name="EligibilityCheck"
          component={EligibilityCheckScreen}
        />
        <Stack.Screen
          name="MyApplications"
          component={MyApplicationsScreen}
        />
        <Stack.Screen
          name={WAREHOUSE_ROUTES.HOME}
          component={WarehouseHomeScreen}
        />
        <Stack.Screen
          name={WAREHOUSE_ROUTES.DETAILS}
          component={WarehouseDetailsScreen}
        />
        <Stack.Screen name={DOCTOR_ROUTES.HOME} component={DoctorHomeScreen} />
        <Stack.Screen name={DOCTOR_ROUTES.LIST} component={DoctorListScreen} />
        <Stack.Screen
          name={DOCTOR_ROUTES.PROFILE}
          component={DoctorProfileScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.BOOK}
          component={BookConsultationScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.CONSULTATION}
          component={ConsultationDetailsScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.MY_CONSULTATIONS}
          component={MyConsultationsScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.REQUESTS}
          component={DoctorRequestsScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.DASHBOARD}
          component={DoctorDashboardScreen}
        />
        <Stack.Screen
          name={DOCTOR_ROUTES.FORM}
          component={DoctorProfileFormScreen}
        />
        {/* older route names, kept so existing links still open */}
        <Stack.Screen
          name="DoctorRequestDetails"
          component={ConsultationDetailsScreen}
        />
        <Stack.Screen
          name="DoctorEditProfile"
          component={DoctorProfileFormScreen}
        />

        {/* Route names: NurseryHome, NurseryPlantDetails, NurseryCart, NurseryCheckout, NurseryOrders, MyOrders, NurseryOrderDetails, SellPlant, MyNurseryListings, NurserySellerOrders, NurserySellerOrderDetails */}
        <Stack.Screen name="NurseryHome" component={NurseryHomeScreen} />
        <Stack.Screen
          name="NurseryPlantDetails"
          component={NurseryPlantDetailsScreen}
        />
        <Stack.Screen name="NurseryCart" component={NurseryCartScreen} />
        <Stack.Screen
          name="NurseryCheckout"
          component={NurseryCheckoutScreen}
        />
        <Stack.Screen name="NurseryOrders" component={NurseryOrdersScreen} />
        <Stack.Screen name="MyOrders" component={NurseryOrdersScreen} />
        <Stack.Screen
          name="NurseryOrderDetails"
          component={NurseryOrderDetailsScreen}
        />
        <Stack.Screen name="SellPlant" component={SellPlantScreen} />
        <Stack.Screen
          name="MyNurseryListings"
          component={MyNurseryListingsScreen}
        />
        <Stack.Screen
          name="NurserySellerOrders"
          component={NurserySellerOrdersScreen}
        />
        <Stack.Screen
          name="NurserySellerOrderDetails"
          component={NurserySellerOrderDetailsScreen}
        />

        {/* Route names: DairyHome, DairyProductDetails, DairyShop, DairyCart, DairyCheckout, DairyOrders, DairyOrderDetails, DairySellerRegister, DairySellerDashboard, DairyProductForm */}
        <Stack.Screen name={DAIRY_ROUTES.HOME} component={DairyHomeScreen} />
        <Stack.Screen name={DAIRY_ROUTES.PRODUCT} component={DairyProductDetailsScreen} />
        <Stack.Screen name={DAIRY_ROUTES.SHOP} component={DairyShopScreen} />
        <Stack.Screen name={DAIRY_ROUTES.CART} component={DairyCartScreen} />
        <Stack.Screen name={DAIRY_ROUTES.CHECKOUT} component={DairyCheckoutScreen} />
        <Stack.Screen name={DAIRY_ROUTES.ORDERS} component={DairyOrdersScreen} />
        <Stack.Screen name={DAIRY_ROUTES.ORDER} component={DairyOrderDetailsScreen} />
        <Stack.Screen name={DAIRY_ROUTES.SELLER_REGISTER} component={DairySellerRegisterScreen} />
        <Stack.Screen name={DAIRY_ROUTES.SELLER_DASHBOARD} component={DairySellerDashboardScreen} />
        <Stack.Screen name={DAIRY_ROUTES.PRODUCT_FORM} component={DairyProductFormScreen} />

        {/* Route names: MarketHome, MarketListingDetails, MarketSell, MarketMyListings, MarketSaved, MarketDeals, MarketDealDetails, MarketSellerProfile */}
        <Stack.Screen name={MARKET_ROUTES.HOME} component={MarketHomeScreen} />
        <Stack.Screen
          name={MARKET_ROUTES.LISTING_DETAILS}
          component={MarketListingDetailsScreen}
        />
        <Stack.Screen name={MARKET_ROUTES.SELL} component={MarketSellScreen} />
        <Stack.Screen
          name={MARKET_ROUTES.MY_LISTINGS}
          component={MarketMyListingsScreen}
        />
        <Stack.Screen
          name={MARKET_ROUTES.SAVED}
          component={MarketSavedScreen}
        />
        <Stack.Screen
          name={MARKET_ROUTES.DEALS}
          component={MarketDealsScreen}
        />
        <Stack.Screen
          name={MARKET_ROUTES.DEAL_DETAILS}
          component={MarketDealDetailsScreen}
        />
        <Stack.Screen
          name={MARKET_ROUTES.SELLER_PROFILE}
          component={MarketSellerProfileScreen}
        />

        {/* Route names: LabourBooking, WorkerDetails, BookLabour, LabourBookingDetails, MyBookings, LabourRequests, LabourProfile, LabourProfileForm */}
        <Stack.Screen name={LABOUR_ROUTES.HOME} component={LabourHomeScreen} />
        <Stack.Screen
          name={LABOUR_ROUTES.ALL}
          component={LabourListScreen}
          initialParams={{ mode: 'all' }}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.NEARBY}
          component={LabourListScreen}
          initialParams={{ mode: 'nearby' }}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.LABOURER_DETAILS}
          component={LabourerDetailsScreen}
        />
        <Stack.Screen name={LABOUR_ROUTES.BOOK} component={BookLabourScreen} />
        <Stack.Screen
          name={LABOUR_ROUTES.BOOKING_DETAILS}
          component={LabourBookingDetailsScreen}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.MY_BOOKINGS}
          component={MyLabourBookingsScreen}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.REQUESTS}
          component={LabourRequestsScreen}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.MY_PROFILE}
          component={MyLabourProfileScreen}
        />
        <Stack.Screen
          name={LABOUR_ROUTES.PROFILE_FORM}
          component={LabourProfileFormScreen}
        />

        {/* Route names: DroneServices, DroneServiceDetails, BookDroneService, ConfirmDroneBooking, DroneBookingSuccess */}
        <Stack.Screen name="DroneServices" component={DroneServicesScreen} />
        <Stack.Screen
          name="DroneServiceDetails"
          component={DroneServiceDetailsScreen}
        />
        <Stack.Screen
          name="BookDroneService"
          component={BookDroneServiceScreen}
        />
        <Stack.Screen
          name="ConfirmDroneBooking"
          component={ConfirmDroneBookingScreen}
        />
        <Stack.Screen
          name="DroneBookingSuccess"
          component={DroneBookingSuccessScreen}
          options={{
            gestureEnabled: false,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

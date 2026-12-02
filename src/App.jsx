import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/auth/Login";
import Dashboard from "./pages/Dashboard";
import DashboardLayout from "./layout/DashboardLayout";
import Product from "./pages/Product/Product";
import Customer from "./pages/Customer/Customer";
import Order from "./pages/Order/Order";
import Deliveries from "./pages/Deliveries/Deliveries";
import Inventory from "./pages/Inventory/Inventory";
import CustomerHelpLine from "./pages/CustomerHelpLine/CustomerHelpLine";
import AddProduct from "./components/AddProduct";
import LocalityManager from "./components/LocalityManager";
import OfferManager from "./components/OfferManager";
import AddOffer from "./components/AddOffer";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import GlobalLoader from "./components/GlobalLoader";
import { ConfirmProvider } from "./components/ConfirmProvider";
import { ToastContainer } from "react-toastify";
import EditProduct from "./components/EditProduct";
import VerifyMail from "./pages/auth/VerifyMail";
import DeliveryPartnerList from "./pages/DeliveryPartner/DeliveryPartnerList";
import DeliveryPartnerDetails from "./components/DeliveryPartnerDetails";
import LocationTracker from "./components/LocationTracker";
import OrderViewDetails from "./components/OrderViewDetails";
import CreateDeliveryPartner from "./components/CreateDeliveryPartner";
import ProtectedRoute from "./components/ProtectedRoute";
import CreateCorporateOrder from "./components/CreateCorporateOrder";
import CorporateOrder from "./pages/CorporateOrder/CorporateOrder";
import CorporateAccounts from "./pages/CorporateAccounts/CorporateAccounts";
import CreateCorporateAccount from "./components/CreateCorporateAccount";
import CorporateOrderView from "./components/CorporateOrderView";
import CorporateOrderEdit from "./components/CorporateOrderEdit";
import OfferList from "./pages/Offer/OfferList";
import CreateOffer from "./components/CreateOffer";
import OfferType from "./components/OfferType";
import EditOffer from "./components/EditOffer";
import AddDeliveryJob from "./components/AddDeliveryJob";
import DeliveryJob from "./pages/DeliveryJob/DeliveryJob";
import AssignDeliveryPartner from "./components/AssignDeliveryPartner";
import AssignOrderToDeliveryJob from "./components/AssignOrderToDeliveryJob";
import CustomerDetails from "./components/CustomerDetails";
import SubscriptionOrder from "./pages/subscriptionOrder/SubscriptionOrder";
import AddInventory from "./components/AddInventory";
import UpdateInventory from "./components/UpdateInventory";
import PackagingJob from "./components/PackagingJob";
import AdhocOrders from "./pages/adhocOrders/AdhocOrders";
import SpecialOrderListing from "./pages/specialOrderListing/SpecialOrderListing";
import SpecialOrderDetails from "./pages/specialOrderListing/SpecialOrderDetails";
import Sales from "./pages/sales/Sales";
import ExpenseListing from "./components/ExpenseListing";
import CreateExpense from "./components/CreateExpense";
import ExpenseCategory from "./components/ExpenseCategory";
import ViewSubscriptionDetails from "./pages/ViewSubscriptionDetails/ViewSubscriptionDetails";
import DueRegister from "./components/DueRegister";
import PublicRoute from "./components/PublicRoute";
import AddOfflineCustomer from "./pages/Customer/AddOfflineCustomer";
import AddCustomerAddress from "./components/AddCustomerAddress";
import AddOfflineOrder from "./pages/Order/AddOfflineOrder";
import AddOfflineSubscription from "./pages/subscriptionOrder/AddOfflineSubscription";
import AdHocSaleForm from "./components/CreateAdhocSale";
import EmployeeList from "./pages/Employee/EmployeeList";
import EmployeeSalary from "./pages/Employee/EmployeeSalary";
import ManageSalary from "./pages/Employee/ManageSalary";
import RegisterEmployee from "./pages/Employee/RegisterEmployee";
import SalaryPaymentLogs from "./pages/Employee/SalaryListing";
import Subscription from "./pages/SubscriptionPlan/SubscriptionListing";
import CreateSubscriptionPlan from "./pages/SubscriptionPlan/CreateSubscriptionPlan";
import useThemeStore from "./zustand/Store/themeStore";

const App = () => {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);

  return (
    <>
      <ConfirmProvider>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          newestOnTop
          theme={resolvedTheme === "dark" ? "dark" : "colored"}
        />
        <BrowserRouter>
          <GlobalLoader />
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/" element={<Login />} />
              <Route path="/verify-mail" element={<VerifyMail />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>

            <Route
              path="/location-tracker/:driverId"
              element={<LocationTracker />}
            />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="product" element={<Product />} />
                <Route path="product/addProduct" element={<AddProduct />} />
                <Route
                  path="product/editProduct/:product_id"
                  element={<EditProduct />}
                />
                <Route path="customer">
                  <Route index element={<Customer />} />

                  <Route
                    path="add-offline-customer"
                    element={<AddOfflineCustomer />}
                  />
                  <Route
                    path="add-address/:userUid"
                    element={<AddCustomerAddress />}
                  />
                </Route>
                <Route path="sales" element={<Sales />} />
                <Route
                  path="due-register"
                  element={<DueRegister theme={resolvedTheme} />}
                />
                <Route path="expense" element={<ExpenseListing />} />
                <Route path="register-employee" element={<RegisterEmployee />} />
                <Route path="employee-list" element={<EmployeeList />} />
                <Route path="salary-list" element={<SalaryPaymentLogs />} />
                <Route path="employee-salary/:employeeId" element={<EmployeeSalary />} />
                <Route path="create-salary" element={<ExpenseListing />} />
                <Route path="manage-employee/:employeeId" element={<ManageSalary />} />
                <Route path="manage-salary/:employeeId" element={<ManageSalary />} />
                <Route path="create-expense" element={<CreateExpense />} />
                <Route path="expense-category" element={<ExpenseCategory />} />
                <Route
                  path="customer/customerDetails/:customerId"
                  element={<CustomerDetails />}
                />
                <Route path="orders">
                  <Route index element={<Order />} />
                  <Route
                    path="add-offline-orders"
                    element={<AddOfflineOrder />}
                  />
                </Route>
                <Route path="adhoc-orders">
                  <Route index element={<AdhocOrders />} />
                  <Route path="create-adhoc-sale" element={<AdHocSaleForm />} />
                </Route>

                <Route path="subscription-orders">
                  <Route index element={<SubscriptionOrder />} />
                  <Route
                    path="add-subscription-orders"
                    element={<AddOfflineSubscription />}
                  />
                </Route>

                <Route
                  path="subscription-details/:subId"
                  element={<ViewSubscriptionDetails />}
                />
                <Route
                  path="special-orders"
                  element={<SpecialOrderListing />}
                />
                <Route path="corporate-orders" element={<CorporateOrder />} />
                <Route
                  path="corporate-orders/details/:id"
                  element={<CorporateOrderView />}
                />
                <Route
                  path="corporate-orders/edit/:id"
                  element={<CorporateOrderEdit />}
                />
                <Route
                  path="corporate-accounts"
                  element={<CorporateAccounts />}
                />
                <Route
                  path="corporate-orders/create-corporate-order"
                  element={<CreateCorporateOrder />}
                />
                <Route
                  path="corporate-accounts/create-corporate-account"
                  element={<CreateCorporateAccount />}
                />
                <Route
                  path="orders/orderDetails/:id"
                  element={<OrderViewDetails />}
                />
                <Route
                  path="special-orders/specialOrderDetails/:id"
                  element={<SpecialOrderDetails />}
                />
                <Route path="packaging-job" element={<PackagingJob />} />
                <Route path="inventory" element={<Inventory />} />
                <Route
                  path="inventory/add-inventory"
                  element={<AddInventory />}
                />
                <Route
                  path="inventory/update-inventory/:id"
                  element={<UpdateInventory />}
                />
                <Route path="delivery-tracking" element={<Deliveries />} />
                <Route path="delivery-job" element={<DeliveryJob />} />
                <Route
                  path="delivery-job/add-delivery-job"
                  element={<AddDeliveryJob />}
                />
                <Route
                  path="delivery-job/:id/assign-partner"
                  element={<AssignDeliveryPartner />}
                />
                <Route
                  path="delivery-job/:id/add-orders"
                  element={<AssignOrderToDeliveryJob />}
                />
                <Route
                  path="deliveryPartners"
                  element={<DeliveryPartnerList />}
                />
                <Route
                  path="deliveryPartnerDetails/:deliveryPersonId"
                  element={<DeliveryPartnerDetails />}
                />
                <Route path="customerHelpLine" element={<CustomerHelpLine />} />
                <Route
                  path="support/locality-manager"
                  element={<LocalityManager />}
                />
                <Route
                  path="support/offer-manager"
                  element={<OfferManager />}
                />
                <Route
                  path="support/offer-manager/add-offer"
                  element={<AddOffer />}
                />
                <Route
                  path="createDeliveryPartner"
                  element={<CreateDeliveryPartner />}
                />
                <Route path="offers" element={<OfferList />} />
                <Route path="offers/create" element={<CreateOffer />} />
                <Route path="offerType" element={<OfferType />} />
                <Route path="offers/edit/:offerId" element={<EditOffer />} />
                <Route path="subscriptionPlans" element={<Subscription/>}/>
                <Route path="subscriptionPlan/create" element={<CreateSubscriptionPlan/>}/>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </ConfirmProvider>
    </>
  );
};

export default App;

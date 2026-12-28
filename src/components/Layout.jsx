import TopBar from "./TopBar";
import Header from "./Header";
import Navbar from "./Navbar";
import Bolsa from "./Bolsa";

function Layout({ children }) {
  return (
    <div className="app">

      <TopBar />
      <Header />

      {children}

      <Bolsa />
      <Navbar />

    </div>
  );
}

export default Layout;

import { Link, useLocation } from "react-router";
import WalletButton from "./wallet-button";
import { Button } from "./ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "./ui/navigation-menu";

const menus = [
  {
    title: "Survey",
    description:
      "Easily collect reliable and trustworthy survey results from your participants",
    links: [
      {
        title: "All surveys",
        to: "/survey/all",
        description:
          "Explore all existing ones and join the survey to get the reward.",
      },
      {
        title: "Create survey",
        to: "/survey/create",
        description:
          "Distribute rewards as you wish to obtain reliable results.",
      },
    ],
  },
  {
    title: "Archive",
    description: "Access finished or past surveys for reference.",
    links: [
      {
        title: "Finished surveys",
        to: "/archive/finished",
        description: "Browse the top trending surveys from previous periods.",
      },
    ],
  },
  {
    title: "Profile",
    description:
      "Manage your surveys, track responses, and update your information.",
    links: [
      {
        title: "My surveys",
        to: "/profile/survey",
        description: "Browse the surveys you have published.",
      },
      {
        title: "My responses",
        to: "/profile/response",
        description: "Browse the responses you have published.",
      },
    ],
  },
];

export default function Navigation({ onConnect }: { onConnect?: () => void }) {
  const { pathname } = useLocation();

  return (
    <header className="fixed inset-x-0 top-0 z-50 grid min-h-20 grid-cols-[1fr_auto_1fr] items-center gap-2 bg-white px-5 py-5 max-sm:grid-cols-2 max-sm:py-3">
      <Link to="/" className="justify-self-start text-lg font-bold">
        DESTAT
      </Link>
      <NavigationMenu
        aria-label="Main navigation"
        className="max-sm:order-3 max-sm:col-span-2 max-sm:justify-self-center"
      >
        <NavigationMenuList className="gap-1">
          <NavigationMenuItem>
            <NavigationMenuLink
              render={<Link to="/dashboard" />}
              className={navigationMenuTriggerStyle({ className: "border-0 bg-transparent shadow-none" })}
              aria-current={pathname === "/dashboard" ? "page" : undefined}
            >
              Dashboard
            </NavigationMenuLink>
          </NavigationMenuItem>
          {menus.map((menu) => (
            <NavigationMenuItem key={menu.title}>
              <NavigationMenuTrigger className="border-0 bg-transparent shadow-none data-popup-open:bg-muted data-open:bg-muted">
                {menu.title}
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[min(500px,calc(100vw-2rem))] gap-2 p-1 sm:grid-cols-[.75fr_1fr]">
                  <li className="sm:row-span-2">
                    <div className="flex h-full min-h-32 flex-col justify-end rounded-md bg-gradient-to-b from-muted/50 to-muted p-4 sm:min-h-[150px]">
                      <div className="mb-2 text-lg font-medium">
                        {menu.title}
                      </div>
                      <p className="text-sm leading-tight text-muted-foreground">
                        {menu.description}
                      </p>
                    </div>
                  </li>
                  {menu.links.map((link) => (
                    <li key={link.to}>
                      <NavigationMenuLink
                        render={<Link to={link.to} />}
                        className="h-full flex-col items-start justify-center gap-1 p-3"
                        aria-current={pathname === link.to ? "page" : undefined}
                      >
                        <div className="text-sm leading-none font-medium">
                          {link.title}
                        </div>
                        <p className="text-sm leading-snug text-muted-foreground">
                          {link.description}
                        </p>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
      {onConnect ? (
        <WalletButton onConnect={onConnect} />
      ) : (
        <Button disabled className="justify-self-end">Connect</Button>
      )}
    </header>
  );
}

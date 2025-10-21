import Link from "next/link"
import { Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StoreCategories } from "@/components/store-categories"
import { StoreProducts } from "@/components/store-products"
import { CartDrawer } from "@/components/cart-drawer"
import Image from "next/image"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="La Ferre de San Sebastián" width={50} height={50} className="rounded-full" />
            <div>
              <h1 className="text-xl md:text-2xl font-serif font-bold leading-tight">La Ferre de San Sebastián</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Ferretería a la orden</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <CartDrawer />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-primary text-white py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-6xl font-serif font-bold mb-4 text-balance">Descubre Nuestra Colección</h2>
          <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto text-pretty">
            Productos de ferretería cuidadosamente seleccionados para ti
          </p>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 mb-8">
            <Package className="h-6 w-6 text-accent" />
            <h2 className="text-3xl font-serif font-bold">Categorías</h2>
          </div>
          <StoreCategories />
        </div>
      </section>

      {/* Products Section */}
      <section className="py-12 md:py-16 bg-muted">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif font-bold mb-8">Productos Destacados</h2>
          <StoreProducts />
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t bg-card">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Image src="/logo.png" alt="Logo" width={32} height={32} className="rounded-full" />
              <span className="font-serif font-bold">La Ferre de San Sebastián</span>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2025 La Ferre de San Sebastián. Todos los derechos reservados.
            </div>
            <Link href="/admin/login">
              <Button variant="ghost" size="sm" className="text-xs">
                Acceso Administrador
              </Button>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

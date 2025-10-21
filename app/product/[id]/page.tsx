"use client"

import { useEffect, useState } from "react"
import { ref, get } from "firebase/database"
import { database } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Package, ShoppingCart } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useCart } from "@/lib/cart-context"
import { useRouter } from "next/navigation"

interface Product {
  id: string
  name: string
  description: string
  price: number
  categoryId: string
  categoryName?: string
  imageUrl?: string
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [categoryName, setCategoryName] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const { addItem } = useCart()
  const router = useRouter()

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const productRef = ref(database, `products/${params.id}`)
        const snapshot = await get(productRef)

        if (snapshot.exists()) {
          const productData = { id: params.id, ...snapshot.val() }
          setProduct(productData)

          // Load category name
          if (productData.categoryId) {
            const categoryRef = ref(database, `categories/${productData.categoryId}`)
            const categorySnapshot = await get(categoryRef)
            if (categorySnapshot.exists()) {
              setCategoryName(categorySnapshot.val().name)
            }
          }
        }
      } catch (error) {
        console.error("Error loading product:", error)
      } finally {
        setLoading(false)
      }
    }

    loadProduct()
  }, [params.id])

  const handleAddToCart = () => {
    if (product) {
      addItem({
        id: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <Package className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Producto no encontrado</h2>
        <Link href="/">
          <Button>Volver a la tienda</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="La Ferre de San Sebastián" width={40} height={40} className="rounded-full" />
            <h1 className="text-lg font-serif font-bold hidden sm:block">La Ferre de San Sebastián</h1>
          </div>
        </div>
      </header>

      {/* Product Detail */}
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Product Image */}
          <div className="aspect-square bg-muted rounded-lg overflow-hidden relative">
            {product.imageUrl ? (
              <Image src={product.imageUrl || "/placeholder.svg"} alt={product.name} fill className="object-cover" />
            ) : (
              <div className="flex items-center justify-center h-full">
                <Package className="h-24 w-24 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            {categoryName && (
              <Badge variant="secondary" className="w-fit mb-4">
                {categoryName}
              </Badge>
            )}
            <h1 className="text-3xl md:text-4xl font-serif font-bold mb-4 text-balance">{product.name}</h1>
            <p className="text-lg text-muted-foreground mb-6 text-pretty">{product.description}</p>
            <div className="text-4xl font-bold text-accent mb-8">${product.price.toFixed(2)}</div>

            <div className="space-y-4">
              <Button size="lg" className="w-full md:w-auto" onClick={handleAddToCart}>
                <ShoppingCart className="h-5 w-5 mr-2" />
                Agregar al Carrito
              </Button>
              <div className="text-sm text-muted-foreground">
                <p>✓ Disponible para entrega</p>
                <p>✓ Garantía de calidad</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

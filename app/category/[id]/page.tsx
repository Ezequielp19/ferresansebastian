"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ref, onValue } from "firebase/database"
import { database } from "@/lib/firebase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Package, Tag, ArrowLeft } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CartDrawer } from "@/components/cart-drawer"

interface Product {
	id: string
	name: string
	description: string
	price: number
	categoryId: string
	imageUrl?: string
}

interface Category {
	id: string
	name: string
}

export default function CategoryPage() {
    const params = useParams<{ id: string }>()
    const router = useRouter()
    const categoryId = params?.id

	const [products, setProducts] = useState<Product[]>([])
	const [categories, setCategories] = useState<Record<string, Category>>({})
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		const categoriesRef = ref(database, "categories")
		const unsubscribeCategories = onValue(categoriesRef, (snapshot) => {
			const data = snapshot.val() as Record<string, { name: string }> | null
			if (data) {
				const map: Record<string, Category> = {}
				Object.keys(data).forEach((key) => {
					map[key] = { id: key, name: data[key].name }
				})
				setCategories(map)
			}
		})

		const productsRef = ref(database, "products")
		const unsubscribeProducts = onValue(productsRef, (snapshot) => {
			const data = snapshot.val() as Record<string, Omit<Product, "id">> | null
			if (data) {
				const arr: Product[] = Object.keys(data).map((key) => ({ id: key, ...data[key] }))
				setProducts(arr)
			} else {
				setProducts([])
			}
			setLoading(false)
		})

		return () => {
			unsubscribeCategories()
			unsubscribeProducts()
		}
	}, [])

	const filteredProducts = useMemo(() => {
		if (!categoryId) return []
		return products.filter((p) => p.categoryId === categoryId)
	}, [products, categoryId])

	const categoryName = categoryId && categories[categoryId]?.name

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header / Navbar */}
            <header className="border-b bg-card">
                <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/">
                            <Image src="/logo.png" alt="La Ferre de San Sebastián" width={40} height={40} className="rounded-full" />
                        </Link>
                        <div>
                            <h1 className="text-lg md:text-xl font-serif font-bold leading-tight">La Ferre de San Sebastián</h1>
                            <p className="text-xs text-muted-foreground hidden sm:block">Ferretería a la orden</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <CartDrawer />
                    </div>
                </div>
            </header>

            <main className="container mx-auto px-4 py-8 flex-1">
                <div className="flex items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-2">
                        <Tag className="h-6 w-6 text-accent" />
                        <h2 className="text-2xl md:text-3xl font-serif font-bold">
                            {categoryName ? `Categoría: ${categoryName}` : "Categoría"}
                        </h2>
                    </div>
                    <div>
                        <Button variant="outline" onClick={() => router.back()}>
                            <ArrowLeft className="h-4 w-4 mr-2" /> Volver
                        </Button>
                    </div>
                </div>

			{loading ? (
				<div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
					{[1, 2, 3, 4].map((i) => (
						<Card key={i} className="animate-pulse">
							<div className="aspect-square bg-muted"></div>
							<CardContent className="p-4">
								<div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
								<div className="h-3 bg-muted rounded w-full mb-2"></div>
								<div className="h-3 bg-muted rounded w-1/2"></div>
							</CardContent>
						</Card>
					))}
				</div>
			) : filteredProducts.length === 0 ? (
				<div className="text-center py-12 text-muted-foreground">
					<Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
					<p>No hay productos en esta categoría</p>
				</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredProducts.map((product) => (
                        <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow h-full">
                            <div className="aspect-square bg-muted relative">
                                {product.imageUrl ? (
                                    <Image src={product.imageUrl || "/placeholder.svg"} alt={product.name} fill className="object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <Package className="h-12 w-12 text-muted-foreground" />
                                    </div>
                                )}
                            </div>
                            <CardContent className="p-4">
                                <h3 className="font-semibold text-lg mb-1 line-clamp-1">{product.name}</h3>
                                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{product.description}</p>
                                <div className="flex items-center justify-between">
                                    <span className="text-xl font-bold text-accent">${product.price.toFixed(2)}</span>
                                    {categoryName && (
                                        <Badge variant="secondary" className="text-xs">
                                            {categoryName}
                                        </Badge>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
            </main>

            {/* Footer spacer if needed in future */}
        </div>
	)
}

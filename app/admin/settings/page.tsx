"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Store, MapPin, DollarSign, CreditCard, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { ref, set, get } from "firebase/database"
import { database } from "@/lib/firebase"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

interface Settings {
  location: {
    latitude: number
    longitude: number
    address: string
  }
  deliveryRadius: number // en km
  deliveryCost: number
  paymentMethods: {
    cash: boolean
    transfer: boolean
    transferInfo: string
  }
}

export default function AdminSettingsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [loadingLocation, setLoadingLocation] = useState(false)

  const [settings, setSettings] = useState<Settings>({
    location: {
      latitude: 0,
      longitude: 0,
      address: "",
    },
    deliveryRadius: 5,
    deliveryCost: 0,
    paymentMethods: {
      cash: true,
      transfer: false,
      transferInfo: "",
    },
  })

  useEffect(() => {
    if (!loading && !user) {
      router.push("/admin/login")
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadSettings()
    }
  }, [user])

  const loadSettings = async () => {
    try {
      const settingsRef = ref(database, "settings")
      const snapshot = await get(settingsRef)
      if (snapshot.exists()) {
        setSettings(snapshot.val())
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    }
  }

  const getCurrentLocation = () => {
    setLoadingLocation(true)
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setSettings((prev) => ({
            ...prev,
            location: {
              ...prev.location,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
          }))
          setLoadingLocation(false)
          toast({
            title: "Ubicación obtenida",
            description: "Se ha detectado tu ubicación actual",
          })
        },
        (error) => {
          setLoadingLocation(false)
          toast({
            title: "Error",
            description: "No se pudo obtener la ubicación. Verifica los permisos.",
            variant: "destructive",
          })
        },
      )
    } else {
      setLoadingLocation(false)
      toast({
        title: "Error",
        description: "Tu navegador no soporta geolocalización",
        variant: "destructive",
      })
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const settingsRef = ref(database, "settings")
      await set(settingsRef, settings)
      toast({
        title: "Configuración guardada",
        description: "Los cambios se han guardado correctamente",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <header className="bg-card border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Store className="h-6 w-6 text-accent" />
              <h1 className="text-2xl font-serif font-bold">Configuración</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Location Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-accent" />
                <CardTitle>Ubicación del Negocio</CardTitle>
              </div>
              <CardDescription>Configura la ubicación de tu negocio para calcular las zonas de entrega</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitud</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={settings.location.latitude}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        location: { ...prev.location, latitude: Number.parseFloat(e.target.value) || 0 },
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitud</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={settings.location.longitude}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        location: { ...prev.location, longitude: Number.parseFloat(e.target.value) || 0 },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <Input
                  id="address"
                  value={settings.location.address}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      location: { ...prev.location, address: e.target.value },
                    }))
                  }
                  placeholder="Ej: Av. Principal 123, San Sebastián"
                />
              </div>
              <Button
                onClick={getCurrentLocation}
                disabled={loadingLocation}
                variant="outline"
                className="w-full bg-transparent"
              >
                <MapPin className="h-4 w-4 mr-2" />
                {loadingLocation ? "Obteniendo ubicación..." : "Detectar mi ubicación actual"}
              </Button>
            </CardContent>
          </Card>

          {/* Delivery Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-accent" />
                <CardTitle>Zona de Entrega</CardTitle>
              </div>
              <CardDescription>Define el radio de entrega y el costo de envío</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="radius">Radio de Entrega</Label>
                <Select
                  value={settings.deliveryRadius.toString()}
                  onValueChange={(value) =>
                    setSettings((prev) => ({
                      ...prev,
                      deliveryRadius: Number.parseInt(value),
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2 km</SelectItem>
                    <SelectItem value="5">5 km</SelectItem>
                    <SelectItem value="10">10 km</SelectItem>
                    <SelectItem value="15">15 km</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  Solo se aceptarán pedidos dentro de este radio desde tu ubicación
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliveryCost">Costo de Envío ($)</Label>
                <Input
                  id="deliveryCost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={settings.deliveryCost}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      deliveryCost: Number.parseFloat(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-accent" />
                <CardTitle>Métodos de Pago</CardTitle>
              </div>
              <CardDescription>Configura los métodos de pago disponibles para tus clientes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="cash"
                  checked={settings.paymentMethods.cash}
                  onCheckedChange={(checked) =>
                    setSettings((prev) => ({
                      ...prev,
                      paymentMethods: { ...prev.paymentMethods, cash: checked as boolean },
                    }))
                  }
                />
                <Label htmlFor="cash" className="cursor-pointer">
                  Efectivo (pago contra entrega)
                </Label>
              </div>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="transfer"
                    checked={settings.paymentMethods.transfer}
                    onCheckedChange={(checked) =>
                      setSettings((prev) => ({
                        ...prev,
                        paymentMethods: { ...prev.paymentMethods, transfer: checked as boolean },
                      }))
                    }
                  />
                  <Label htmlFor="transfer" className="cursor-pointer">
                    Transferencia bancaria
                  </Label>
                </div>
                {settings.paymentMethods.transfer && (
                  <div className="ml-6 space-y-2">
                    <Label htmlFor="transferInfo">Datos para Transferencia</Label>
                    <Textarea
                      id="transferInfo"
                      value={settings.paymentMethods.transferInfo}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          paymentMethods: { ...prev.paymentMethods, transferInfo: e.target.value },
                        }))
                      }
                      placeholder="Ej: Banco: Banco Nacional&#10;CBU: 1234567890123456789012&#10;Alias: FERRE.SAN.SEBASTIAN&#10;Titular: Juan Pérez"
                      rows={5}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button onClick={handleSave} disabled={saving} className="w-full" size="lg">
            <DollarSign className="h-4 w-4 mr-2" />
            {saving ? "Guardando..." : "Guardar Configuración"}
          </Button>
        </div>
      </main>
    </div>
  )
}

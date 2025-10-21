"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { MapPin, AlertCircle, CheckCircle2, Loader2, MessageCircle } from "lucide-react"
import { ref, get } from "firebase/database"
import { database } from "@/lib/firebase"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  imageUrl?: string
}

interface CheckoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  subtotal: number
  items: CartItem[]
  onConfirm: (orderData: OrderData) => void
}

export interface OrderData {
  customerName: string
  customerPhone: string
  customerAddress: string
  customerLocation: {
    latitude: number
    longitude: number
  }
  paymentMethod: "cash" | "transfer"
  notes: string
}

interface Settings {
  location: {
    latitude: number
    longitude: number
    address: string
  }
  deliveryRadius: number
  deliveryCost: number
  paymentMethods: {
    cash: boolean
    transfer: boolean
    transferInfo: string
  }
}

export function CheckoutDialog({ open, onOpenChange, subtotal, items, onConfirm }: CheckoutDialogProps) {
  const { toast } = useToast()
  const [step, setStep] = useState<"location" | "details">("location")
  const [loadingLocation, setLoadingLocation] = useState(false)
  const [validatingLocation, setValidatingLocation] = useState(false)
  const [locationValid, setLocationValid] = useState<boolean | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [distance, setDistance] = useState<number | null>(null)

  const [orderData, setOrderData] = useState<OrderData>({
    customerName: "",
    customerPhone: "",
    customerAddress: "",
    customerLocation: {
      latitude: 0,
      longitude: 0,
    },
    paymentMethod: "cash",
    notes: "",
  })

  useEffect(() => {
    if (open) {
      loadSettings()
      setStep("location")
      setLocationValid(null)
      setDistance(null)
    }
  }, [open])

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

  // Haversine formula to calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const detectLocation = () => {
    setLoadingLocation(true)
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const userLat = position.coords.latitude
          const userLon = position.coords.longitude

          setOrderData((prev) => ({
            ...prev,
            customerLocation: {
              latitude: userLat,
              longitude: userLon,
            },
          }))

          setLoadingLocation(false)
          validateLocation(userLat, userLon)
        },
        (error) => {
          setLoadingLocation(false)
          toast({
            title: "Error",
            description: "No se pudo obtener tu ubicación. Verifica los permisos del navegador.",
            variant: "destructive",
          })
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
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

  const validateLocation = async (userLat: number, userLon: number) => {
    if (!settings) return

    setValidatingLocation(true)

    const dist = calculateDistance(settings.location.latitude, settings.location.longitude, userLat, userLon)

    setDistance(dist)

    setTimeout(() => {
      setValidatingLocation(false)
      if (dist <= settings.deliveryRadius) {
        setLocationValid(true)
        toast({
          title: "¡Ubicación válida!",
          description: `Estás a ${dist.toFixed(2)} km de nuestro negocio. Realizamos entregas en tu zona.`,
        })
      } else {
        setLocationValid(false)
        toast({
          title: "Fuera de zona de entrega",
          description: `Estás a ${dist.toFixed(2)} km. Solo entregamos dentro de ${settings.deliveryRadius} km.`,
          variant: "destructive",
        })
      }
    }, 1000)
  }

  const handleContinue = () => {
    if (locationValid) {
      setStep("details")
    }
  }

  const generateWhatsAppMessage = () => {
    const deliveryCost = settings?.deliveryCost || 0
    const total = subtotal + deliveryCost
    
    let message = `¡Hola! Quiero hacer un pedido:\n\n`
    
    // Agregar items del carrito
    items.forEach((item) => {
      message += `• ${item.name} x${item.quantity} - $${(item.price * item.quantity).toFixed(2)}\n`
    })
    
    message += `\n📋 *Datos del cliente:*\n`
    message += `• Nombre: ${orderData.customerName}\n`
    message += `• Teléfono: ${orderData.customerPhone}\n`
    message += `• Dirección: ${orderData.customerAddress}\n`
    message += `• Método de pago: ${orderData.paymentMethod === 'cash' ? 'Efectivo' : 'Transferencia bancaria'}\n`
    
    if (orderData.notes) {
      message += `• Notas: ${orderData.notes}\n`
    }
    
    message += `\n💰 *Resumen del pedido:*\n`
    message += `• Subtotal: $${subtotal.toFixed(2)}\n`
    message += `• Envío: $${deliveryCost.toFixed(2)}\n`
    message += `• Total: $${total.toFixed(2)}\n`
    
    return encodeURIComponent(message)
  }

  const openWhatsApp = () => {
    const message = generateWhatsAppMessage()
    const whatsappUrl = `https://wa.me/541162730204?text=${message}`
    window.open(whatsappUrl, '_blank')
  }

  const handleConfirm = () => {
    if (!orderData.customerName || !orderData.customerPhone || !orderData.customerAddress) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive",
      })
      return
    }
    onConfirm(orderData)
  }

  const deliveryCost = settings?.deliveryCost || 0
  const total = subtotal + deliveryCost

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enviar Pedido por WhatsApp</DialogTitle>
          <DialogDescription>
            {step === "location"
              ? "Primero necesitamos validar que estés dentro de nuestra zona de entrega"
              : "Completa tus datos para enviar el pedido por WhatsApp"}
          </DialogDescription>
        </DialogHeader>

        {step === "location" ? (
          <div className="space-y-4">
            <Alert>
              <MapPin className="h-4 w-4" />
              <AlertDescription>
                <strong>¿Por qué necesitamos tu ubicación?</strong>
                <br />
                Solo realizamos entregas en un radio de <strong>{settings?.deliveryRadius || 5} km</strong> desde
                nuestro negocio en {settings?.location.address || "San Sebastián"}. Necesitamos verificar que estés
                dentro de nuestra zona de entrega antes de procesar tu pedido.
              </AlertDescription>
            </Alert>

            <Button
              onClick={detectLocation}
              disabled={loadingLocation || validatingLocation}
              className="w-full"
              size="lg"
            >
              {loadingLocation ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Detectando ubicación...
                </>
              ) : validatingLocation ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Validando zona de entrega...
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4 mr-2" />
                  Detectar mi ubicación
                </>
              )}
            </Button>

            {locationValid === true && (
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  ¡Perfecto! Estás dentro de nuestra zona de entrega ({distance?.toFixed(2)} km de distancia).
                </AlertDescription>
              </Alert>
            )}

            {locationValid === false && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Lo sentimos, estás fuera de nuestra zona de entrega. Estás a {distance?.toFixed(2)} km y solo
                  entregamos dentro de {settings?.deliveryRadius} km.
                </AlertDescription>
              </Alert>
            )}

            {locationValid === true && (
              <Button onClick={handleContinue} className="w-full" size="lg">
                Continuar para enviar por WhatsApp
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre completo *</Label>
              <Input
                id="name"
                value={orderData.customerName}
                onChange={(e) => setOrderData((prev) => ({ ...prev, customerName: e.target.value }))}
                placeholder="Juan Pérez"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono *</Label>
              <Input
                id="phone"
                type="tel"
                value={orderData.customerPhone}
                onChange={(e) => setOrderData((prev) => ({ ...prev, customerPhone: e.target.value }))}
                placeholder="+54 9 11 1234-5678"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Dirección de entrega *</Label>
              <Textarea
                id="address"
                value={orderData.customerAddress}
                onChange={(e) => setOrderData((prev) => ({ ...prev, customerAddress: e.target.value }))}
                placeholder="Calle, número, piso, departamento, referencias"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Método de pago *</Label>
              <RadioGroup
                value={orderData.paymentMethod}
                onValueChange={(value: "cash" | "transfer") =>
                  setOrderData((prev) => ({ ...prev, paymentMethod: value }))
                }
              >
                {settings?.paymentMethods.cash && (
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="cash" id="cash" />
                    <Label htmlFor="cash" className="cursor-pointer font-normal">
                      Efectivo (pago contra entrega)
                    </Label>
                  </div>
                )}
                {settings?.paymentMethods.transfer && (
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="transfer" id="transfer" />
                    <Label htmlFor="transfer" className="cursor-pointer font-normal">
                      Transferencia bancaria
                    </Label>
                  </div>
                )}
              </RadioGroup>
            </div>

            {orderData.paymentMethod === "transfer" && settings?.paymentMethods.transferInfo && (
              <Alert>
                <AlertDescription>
                  <strong>Datos para transferencia:</strong>
                  <pre className="mt-2 text-sm whitespace-pre-wrap font-mono">
                    {settings.paymentMethods.transferInfo}
                  </pre>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">Notas adicionales (opcional)</Label>
              <Textarea
                id="notes"
                value={orderData.notes}
                onChange={(e) => setOrderData((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Ej: Timbre roto, llamar por teléfono"
                rows={2}
              />
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Envío:</span>
                <span>${deliveryCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total:</span>
                <span className="text-accent">${total.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <Button 
                onClick={openWhatsApp} 
                className="w-full bg-green-600 hover:bg-green-700 text-white"
                size="lg"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Enviar pedido por WhatsApp
              </Button>
              
              <Button variant="outline" onClick={() => setStep("location")} className="w-full">
                Volver
              </Button>
              
              <p className="text-xs text-muted-foreground text-center">
                Tu pedido se enviará directamente por WhatsApp al número 1162730204
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

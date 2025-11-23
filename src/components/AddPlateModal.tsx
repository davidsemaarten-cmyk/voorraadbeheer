import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select'
import { Textarea } from './ui/textarea'
import { useAddPlate } from '@/hooks/usePlates'
import { useMaterials } from '@/hooks/useMaterials'
import { useAuth } from '@/hooks/useAuth'

interface AddPlateModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function AddPlateModal({ open, onOpenChange }: AddPlateModalProps) {
  const { user } = useAuth()
  const { data: materials } = useMaterials()
  const addPlateMutation = useAddPlate()

  const [selectedMaterialId, setSelectedMaterialId] = useState('')
  const [thickness, setThickness] = useState('')
  const [width, setWidth] = useState('')
  const [length, setLength] = useState('')
  const [weight, setWeight] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [barcode, setBarcode] = useState('')

  const selectedMaterial = materials?.find(m => m.id === selectedMaterialId)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!user || !selectedMaterial) return

    addPlateMutation.mutate(
      {
        material_prefix: selectedMaterial.plaatcode,
        quality: selectedMaterial.naam,
        thickness: parseFloat(thickness),
        width: parseFloat(width),
        length: parseFloat(length),
        weight: weight ? parseFloat(weight) : undefined,
        location: location || undefined,
        notes: notes || undefined,
        barcode: barcode || undefined,
        created_by: user.id,
      },
      {
        onSuccess: () => {
          resetForm()
          onOpenChange(false)
        },
      }
    )
  }

  function resetForm() {
    setSelectedMaterialId('')
    setThickness('')
    setWidth('')
    setLength('')
    setWeight('')
    setLocation('')
    setNotes('')
    setBarcode('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogClose onClick={() => onOpenChange(false)} />
        <DialogHeader>
          <DialogTitle>Nieuwe Plaat Toevoegen</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="material">Materiaal *</Label>
            <Select value={selectedMaterialId} onValueChange={setSelectedMaterialId} required>
              <SelectTrigger id="material">
                <SelectValue placeholder="Selecteer materiaal" />
              </SelectTrigger>
              <SelectContent>
                {materials?.map((material) => (
                  <SelectItem key={material.id} value={material.id}>
                    {material.naam}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedMaterial && (
              <p className="text-sm text-muted-foreground">
                Plaatcode: {selectedMaterial.plaatcode}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="thickness">Dikte (mm) *</Label>
              <Input
                id="thickness"
                type="number"
                step="0.01"
                min="0.01"
                value={thickness}
                onChange={(e) => setThickness(e.target.value)}
                required
                placeholder="10.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="width">Breedte (mm) *</Label>
              <Input
                id="width"
                type="number"
                step="0.01"
                min="0.01"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                required
                placeholder="1000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="length">Lengte (mm) *</Label>
              <Input
                id="length"
                type="number"
                step="0.01"
                min="0.01"
                value={length}
                onChange={(e) => setLength(e.target.value)}
                required
                placeholder="2000"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="weight">Gewicht (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.01"
                min="0"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Optioneel"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Locatie</Label>
              <Input
                id="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="bijv. Rek A3"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="barcode">Barcode/QR Code</Label>
            <Input
              id="barcode"
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Voor toekomstige QR-code scanning"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notities</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extra informatie over deze plaat"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Annuleren
            </Button>
            <Button type="submit" disabled={addPlateMutation.isPending}>
              {addPlateMutation.isPending ? 'Toevoegen...' : 'Plaat Toevoegen'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

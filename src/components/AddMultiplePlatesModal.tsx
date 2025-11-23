import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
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
import { RadioGroup, RadioGroupItem } from './ui/radio-group'
import { Checkbox } from './ui/checkbox'
import { useAddMultiplePlates } from '@/hooks/usePlates'
import { useMaterials } from '@/hooks/useMaterials'
import { useAuth } from '@/hooks/useAuth'
import { LocationDistribution } from '@/types/database'
import { Plus, Minus, AlertCircle } from 'lucide-react'

interface AddMultiplePlatesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type WizardStep = 'basics' | 'location-choice' | 'location-select' | 'distribution' | 'confirmation'
type LocationMode = 'single' | 'multiple'

export default function AddMultiplePlatesModal({ open, onOpenChange }: AddMultiplePlatesModalProps) {
  const { user } = useAuth()
  const { data: materials } = useMaterials()
  const addMultiplePlatesMutation = useAddMultiplePlates()

  // Step 1: Basics
  const [step, setStep] = useState<WizardStep>('basics')
  const [selectedMaterialId, setSelectedMaterialId] = useState('')
  const [thickness, setThickness] = useState('')
  const [width, setWidth] = useState('')
  const [length, setLength] = useState('')
  const [weight, setWeight] = useState('')
  const [count, setCount] = useState(1)
  const [notes, setNotes] = useState('')
  const [barcode, setBarcode] = useState('')

  // Step 2: Location choice
  const [locationMode, setLocationMode] = useState<LocationMode>('single')

  // Step 3: Location selection
  const [singleLocation, setSingleLocation] = useState('')
  const [availableLocations] = useState([
    'Lade 1', 'Lade 2', 'Lade 3', 'Lade 4', 'Lade 5',
    'Rek A1', 'Rek A2', 'Rek A3', 'Rek B1', 'Rek B2'
  ])
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])

  // Step 4: Distribution
  const [distributions, setDistributions] = useState<LocationDistribution[]>([])

  // Generated plate numbers for confirmation
  const [generatedNumbers, setGeneratedNumbers] = useState<string[]>([])

  const selectedMaterial = materials?.find(m => m.id === selectedMaterialId)

  // Reset distributions when locations change
  useEffect(() => {
    if (locationMode === 'multiple' && selectedLocations.length > 0) {
      const evenDistribution = Math.floor(count / selectedLocations.length)
      const remainder = count % selectedLocations.length

      const newDistributions = selectedLocations.map((loc, idx) => ({
        location: loc,
        count: evenDistribution + (idx < remainder ? 1 : 0)
      }))

      setDistributions(newDistributions)
    }
  }, [selectedLocations, locationMode, count])

  function handleBasicsNext(e: React.FormEvent) {
    e.preventDefault()
    if (count === 1) {
      // Skip location choice for single plate
      setLocationMode('single')
      setStep('location-select')
    } else {
      setStep('location-choice')
    }
  }

  function handleLocationChoiceNext() {
    setStep('location-select')
  }

  function handleLocationSelectNext() {
    if (locationMode === 'single') {
      // Go directly to confirmation
      setDistributions([{ location: singleLocation, count }])
      setStep('confirmation')
    } else {
      if (selectedLocations.length === 0) return
      if (selectedLocations.length === 1) {
        // Only one location selected, treat as single
        setDistributions([{ location: selectedLocations[0], count }])
        setStep('confirmation')
      } else {
        setStep('distribution')
      }
    }
  }

  function handleDistributionChange(location: string, value: string) {
    const newCount = parseInt(value) || 0
    setDistributions(prev =>
      prev.map(d => d.location === location ? { ...d, count: newCount } : d)
    )
  }

  function isDistributionValid(): boolean {
    const total = distributions.reduce((sum, d) => sum + d.count, 0)
    return total === count && distributions.every(d => d.count > 0)
  }

  function handleDistributionNext() {
    if (!isDistributionValid()) return
    setStep('confirmation')
  }

  function handleSubmit() {
    if (!user || !selectedMaterial) return

    addMultiplePlatesMutation.mutate(
      {
        material_prefix: selectedMaterial.plaatcode,
        quality: selectedMaterial.naam,
        thickness: parseFloat(thickness),
        width: parseFloat(width),
        length: parseFloat(length),
        weight: weight ? parseFloat(weight) : undefined,
        notes: notes || undefined,
        barcode: barcode || undefined,
        created_by: user.id,
        distributions,
        totalCount: count,
      },
      {
        onSuccess: (result) => {
          setGeneratedNumbers(result.plateNumbers)
          resetForm()
          onOpenChange(false)
        },
      }
    )
  }

  function resetForm() {
    setStep('basics')
    setSelectedMaterialId('')
    setThickness('')
    setWidth('')
    setLength('')
    setWeight('')
    setCount(1)
    setNotes('')
    setBarcode('')
    setLocationMode('single')
    setSingleLocation('')
    setSelectedLocations([])
    setDistributions([])
  }

  function toggleLocation(location: string) {
    setSelectedLocations(prev =>
      prev.includes(location)
        ? prev.filter(l => l !== location)
        : [...prev, location]
    )
  }

  const distributionTotal = distributions.reduce((sum, d) => sum + d.count, 0)
  const distributionError = distributionTotal !== count

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {count === 1 ? 'Nieuwe Plaat Toevoegen' : `${count} Platen Toevoegen`}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Basics */}
        {step === 'basics' && (
          <form onSubmit={handleBasicsNext} className="space-y-4">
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

            <div className="space-y-2">
              <Label htmlFor="count">Aantal platen *</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setCount(Math.max(1, count - 1))}
                  disabled={count <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  id="count"
                  type="number"
                  min="1"
                  max="20"
                  value={count}
                  onChange={(e) => setCount(Math.min(20, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="text-center text-lg font-semibold w-24"
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setCount(Math.min(20, count + 1))}
                  disabled={count >= 20}
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground">(max 20)</span>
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
                <Label htmlFor="barcode">Barcode/QR Code</Label>
                <Input
                  id="barcode"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Optioneel"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notities</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra informatie over deze platen"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Annuleren
              </Button>
              <Button type="submit">Volgende</Button>
            </div>
          </form>
        )}

        {/* Step 2: Location Choice */}
        {step === 'location-choice' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <Label>Hoe wilt u de platen verdelen?</Label>
              <RadioGroup value={locationMode} onValueChange={(v) => setLocationMode(v as LocationMode)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="single" id="single" />
                  <Label htmlFor="single" className="font-normal cursor-pointer">
                    Alle platen op dezelfde locatie
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="multiple" id="multiple" />
                  <Label htmlFor="multiple" className="font-normal cursor-pointer">
                    Verdelen over meerdere locaties
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex justify-between pt-4">
              <Button type="button" variant="outline" onClick={() => setStep('basics')}>
                Terug
              </Button>
              <Button onClick={handleLocationChoiceNext}>Volgende</Button>
            </div>
          </div>
        )}

        {/* Step 3: Location Selection */}
        {step === 'location-select' && (
          <div className="space-y-6">
            {locationMode === 'single' ? (
              <div className="space-y-2">
                <Label htmlFor="location">Selecteer locatie *</Label>
                <Select value={singleLocation} onValueChange={setSingleLocation} required>
                  <SelectTrigger id="location">
                    <SelectValue placeholder="Kies een locatie" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLocations.map((loc) => (
                      <SelectItem key={loc} value={loc}>
                        {loc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-4">
                <Label>Selecteer locaties (minimaal 2) *</Label>
                <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 border rounded-md">
                  {availableLocations.map((loc) => (
                    <div key={loc} className="flex items-center space-x-2">
                      <Checkbox
                        id={loc}
                        checked={selectedLocations.includes(loc)}
                        onCheckedChange={() => toggleLocation(loc)}
                      />
                      <Label htmlFor={loc} className="font-normal cursor-pointer">
                        {loc}
                      </Label>
                    </div>
                  ))}
                </div>
                {selectedLocations.length === 1 && (
                  <p className="text-sm text-amber-600 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Selecteer minimaal 2 locaties of kies "Alle platen op dezelfde locatie"
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(count === 1 ? 'basics' : 'location-choice')}
              >
                Terug
              </Button>
              <Button
                onClick={handleLocationSelectNext}
                disabled={locationMode === 'single' ? !singleLocation : selectedLocations.length === 0}
              >
                Volgende
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Distribution */}
        {step === 'distribution' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Verdeel {count} platen over locaties</Label>
                <span className={`text-sm font-medium ${distributionError ? 'text-red-600' : 'text-green-600'}`}>
                  Totaal: {distributionTotal} / {count}
                </span>
              </div>

              <div className="space-y-3">
                {distributions.map((dist, idx) => (
                  <div key={dist.location} className="flex items-center gap-4">
                    <Label className="w-32">{dist.location}:</Label>
                    <Input
                      type="number"
                      min="0"
                      max={count}
                      value={dist.count}
                      onChange={(e) => handleDistributionChange(dist.location, e.target.value)}
                      className="w-24"
                    />
                    {idx === 0 && (
                      <span className="text-xs text-muted-foreground">
                        (Laatste wordt automatisch berekend)
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {distributionError && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
                  <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Verdeling klopt niet</p>
                    <p>De som moet gelijk zijn aan {count} platen en elke locatie moet minimaal 1 plaat hebben.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between pt-4">
              <Button type="button" variant="outline" onClick={() => setStep('location-select')}>
                Terug
              </Button>
              <Button onClick={handleDistributionNext} disabled={!isDistributionValid()}>
                Volgende
              </Button>
            </div>
          </div>
        )}

        {/* Step 5: Confirmation */}
        {step === 'confirmation' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-semibold">Overzicht</h3>

              <div className="space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Materiaal:</span>
                  <span className="font-medium">{selectedMaterial?.naam}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Plaatcode:</span>
                  <span className="font-medium">{selectedMaterial?.plaatcode}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Afmetingen:</span>
                  <span className="font-medium">{thickness}mm × {width}mm × {length}mm</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-muted-foreground">Totaal aantal:</span>
                  <span className="font-medium">{count} platen</span>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-3">Verdeling per locatie:</h4>
                <div className="space-y-2">
                  {distributions.map((dist) => (
                    <div key={dist.location} className="flex justify-between items-center p-2 bg-muted rounded">
                      <span className="font-medium">{dist.location}</span>
                      <span className="text-muted-foreground">{dist.count}× platen</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-900 mb-1">Let op!</p>
                    <p className="text-amber-800">
                      Na het opslaan krijgt u een overzicht met alle gegenereerde plaatnummers.
                      Schrijf deze nummers op de bijbehorende platen voordat u ze opbergt.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(locationMode === 'multiple' && selectedLocations.length > 1 ? 'distribution' : 'location-select')}
              >
                Terug
              </Button>
              <Button onClick={handleSubmit} disabled={addMultiplePlatesMutation.isPending}>
                {addMultiplePlatesMutation.isPending ? 'Opslaan...' : `${count} Platen Opslaan`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

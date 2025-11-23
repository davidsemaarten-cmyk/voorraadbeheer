import { useState } from 'react'
import Layout from '@/components/Layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUsers, useUpdateUserRole, useUpdateUserProfile } from '@/hooks/useUsers'
import { useMaterials, useAddMaterial, useUpdateMaterial, useDeleteMaterial } from '@/hooks/useMaterials'
import { Search, Users, Package2, UserCog, Plus, Pencil, Trash2, Key } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { Profile, Material } from '@/types/database'

export default function Admin() {
  const { data: users, isLoading: usersLoading } = useUsers()
  const { data: materials, isLoading: materialsLoading } = useMaterials()
  const updateRoleMutation = useUpdateUserRole()
  const updateProfileMutation = useUpdateUserProfile()
  const addMaterialMutation = useAddMaterial()
  const updateMaterialMutation = useUpdateMaterial()
  const deleteMaterialMutation = useDeleteMaterial()

  const [searchQuery, setSearchQuery] = useState('')
  const [editingUser, setEditingUser] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')

  const [editingMaterial, setEditingMaterial] = useState<string | null>(null)
  const [editMaterialPrefix, setEditMaterialPrefix] = useState('')
  const [editMaterialQualities, setEditMaterialQualities] = useState('')

  const [newMaterialPrefix, setNewMaterialPrefix] = useState('')
  const [newQualityName, setNewQualityName] = useState('')
  const [newQualitySuffix, setNewQualitySuffix] = useState('')
  const [qualitiesList, setQualitiesList] = useState<Array<{ name: string; suffix: string }>>([])

  // Temporary state for adding material
  const [isAddingMaterial, setIsAddingMaterial] = useState(false)

  const filteredUsers = users?.filter(user => {
    const query = searchQuery.toLowerCase()
    return (
      user.full_name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    )
  })

  function handleRoleChange(userId: string, newRole: string) {
    updateRoleMutation.mutate({ userId, role: newRole })
  }

  function handleEditUser(user: Profile) {
    setEditingUser(user.id)
    setEditName(user.full_name)
    setEditEmail(user.email)
  }

  function handleSaveUser(userId: string) {
    const updates: any = {}
    if (editName.trim()) updates.full_name = editName
    if (editEmail.trim()) updates.email = editEmail

    if (Object.keys(updates).length > 0) {
      updateProfileMutation.mutate(
        { userId, ...updates },
        {
          onSuccess: () => {
            setEditingUser(null)
            setEditName('')
            setEditEmail('')
          },
        }
      )
    }
  }

  function handleEditMaterial(material: Material) {
    setEditingMaterial(material.id)
    setEditMaterialPrefix(material.plaatcode)
    setEditMaterialQualities(material.naam)
  }

  function handleSaveMaterial(materialId: string) {
    if (!editMaterialPrefix.trim() || !editMaterialQualities.trim()) return

    const plaatcode = editMaterialPrefix.toUpperCase().trim()
    const naam = editMaterialQualities.trim()

    updateMaterialMutation.mutate(
      {
        id: materialId,
        prefix: plaatcode, // Backwards compatibility
        plaatcode,
        naam,
      },
      {
        onSuccess: () => {
          setEditingMaterial(null)
          setEditMaterialPrefix('')
          setEditMaterialQualities('')
        },
      }
    )
  }

  function handleDeleteMaterial(materialId: string, prefix: string) {
    if (confirm(`Weet je zeker dat je materiaaltype "${prefix}" wilt verwijderen?`)) {
      deleteMaterialMutation.mutate(materialId)
    }
  }

  function handleAddQualityToList() {
    if (!newQualityName.trim() || !newQualitySuffix.trim()) return

    // Validate suffix: max 2 characters, alphanumeric
    const suffix = newQualitySuffix.toUpperCase().trim()
    if (suffix.length > 2 || !/^[A-Z0-9]{1,2}$/.test(suffix)) {
      alert('Afkorting moet 1-2 tekens zijn (letters of cijfers)')
      return
    }

    // Check for duplicate suffix
    if (qualitiesList.some(q => q.suffix === suffix)) {
      alert('Deze afkorting bestaat al in de lijst')
      return
    }

    setQualitiesList([...qualitiesList, { name: newQualityName.trim(), suffix }])
    setNewQualityName('')
    setNewQualitySuffix('')
  }

  function handleRemoveQuality(index: number) {
    setQualitiesList(qualitiesList.filter((_, i) => i !== index))
  }

  function handleSubmitMaterials() {
    if (!newMaterialPrefix.trim() || qualitiesList.length === 0) {
      alert('Voeg minimaal 1 kwaliteit toe')
      return
    }

    // Create one material per quality with new schema
    const basePrefix = newMaterialPrefix.toUpperCase().trim()

    qualitiesList.forEach((quality) => {
      addMaterialMutation.mutate({
        prefix: `${basePrefix}${quality.suffix}`, // Backwards compatibility
        plaatcode: `${basePrefix}${quality.suffix}`, // Used for plate numbering
        naam: quality.name, // Full name for UI display
      })
    })

    // Reset form
    setNewMaterialPrefix('')
    setQualitiesList([])
    setIsAddingMaterial(false)
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'werkvoorbereider':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'werkplaats':
        return 'bg-green-100 text-green-800 border-green-200'
      default:
        return ''
    }
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Admin Paneel</h2>
          <p className="text-muted-foreground mt-2">
            Beheer gebruikers en materialen
          </p>
        </div>

        {/* Gebruikersbeheer */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Gebruikersbeheer
                </CardTitle>
                <CardDescription className="mt-1">
                  Beheer gebruikersrollen en profielen
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Zoek op naam, email of rol..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {usersLoading ? (
                <p className="text-center text-muted-foreground py-8">Gebruikers laden...</p>
              ) : (
                <div className="space-y-3">
                  {filteredUsers?.map((user) => (
                    <div
                      key={user.id}
                      className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          {editingUser === user.id ? (
                            <div className="space-y-3">
                              <div>
                                <label className="text-sm font-medium mb-1 block">Naam</label>
                                <Input
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  placeholder="Volledige naam"
                                />
                              </div>
                              <div>
                                <label className="text-sm font-medium mb-1 block">Email</label>
                                <Input
                                  value={editEmail}
                                  onChange={(e) => setEditEmail(e.target.value)}
                                  placeholder="email@example.com"
                                  type="email"
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleSaveUser(user.id)}
                                  disabled={updateProfileMutation.isPending}
                                >
                                  Opslaan
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingUser(null)
                                    setEditName('')
                                    setEditEmail('')
                                  }}
                                >
                                  Annuleren
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-lg">{user.full_name}</h3>
                                <Badge
                                  className={getRoleBadgeColor(user.role)}
                                  variant="outline"
                                >
                                  {user.role}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Aangemaakt op {formatDate(user.created_at)}
                              </p>
                            </>
                          )}
                        </div>

                        {editingUser !== user.id && (
                          <div className="flex items-center gap-2">
                            <Select
                              value={user.role}
                              onValueChange={(value) => handleRoleChange(user.id, value)}
                              disabled={updateRoleMutation.isPending}
                            >
                              <SelectTrigger className="w-[180px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="werkvoorbereider">Werkvoorbereider</SelectItem>
                                <SelectItem value="werkplaats">Werkplaats</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditUser(user)}
                            >
                              <UserCog className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Materiaaltypen beheer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package2 className="h-5 w-5" />
              Materiaaltypen
            </CardTitle>
            <CardDescription>
              Beheer beschikbare materialen en kwaliteiten
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Bestaande materialen */}
              {materialsLoading ? (
                <p className="text-center text-muted-foreground py-8">Materialen laden...</p>
              ) : (
                <div className="space-y-3">
                  {materials?.map((material) => (
                    <div
                      key={material.id}
                      className="p-4 border rounded-lg"
                    >
                      {editingMaterial === material.id ? (
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm font-medium mb-1 block">
                              Plaatcode (gebruikt voor nummering)
                            </label>
                            <Input
                              value={editMaterialPrefix}
                              onChange={(e) => setEditMaterialPrefix(e.target.value)}
                              placeholder="S235ZW, ALU, RVS304"
                              className="font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium mb-1 block">
                              Naam (weergave in UI)
                            </label>
                            <Input
                              value={editMaterialQualities}
                              onChange={(e) => setEditMaterialQualities(e.target.value)}
                              placeholder="bijv. S235 zwart"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleSaveMaterial(material.id)}
                              disabled={updateMaterialMutation.isPending}
                            >
                              Opslaan
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingMaterial(null)
                                setEditMaterialPrefix('')
                                setEditMaterialQualities('')
                              }}
                            >
                              Annuleren
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-lg mb-2">{material.naam}</h3>
                            <div className="flex gap-2 text-sm text-muted-foreground">
                              <span>Plaatcode: <span className="font-mono font-medium text-foreground">{material.plaatcode}</span></span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditMaterial(material)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteMaterial(material.id, material.plaatcode)}
                              disabled={deleteMaterialMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Nieuw materiaal toevoegen */}
              <div className="pt-4 border-t">
                <h4 className="font-semibold mb-4">Nieuw materiaaltype toevoegen</h4>

                <div className="space-y-4">
                  {/* Step 1: Materiaal prefix */}
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Materiaal Prefix (bijv. S235, ALU, RVS)
                    </label>
                    <Input
                      value={newMaterialPrefix}
                      onChange={(e) => setNewMaterialPrefix(e.target.value)}
                      placeholder="S235"
                      className="max-w-xs"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Basis materiaalcode zonder kwaliteit
                    </p>
                  </div>

                  {/* Step 2: Kwaliteiten toevoegen */}
                  {newMaterialPrefix && (
                    <div className="border rounded-lg p-4 bg-muted/20">
                      <h5 className="font-medium mb-3">Kwaliteiten toevoegen aan {newMaterialPrefix}</h5>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                          <label className="text-sm font-medium mb-1 block">
                            Kwaliteit naam
                          </label>
                          <Input
                            value={newQualityName}
                            onChange={(e) => setNewQualityName(e.target.value)}
                            placeholder="S235 zwart"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">
                            Afkorting (max 2)
                          </label>
                          <Input
                            value={newQualitySuffix}
                            onChange={(e) => setNewQualitySuffix(e.target.value.toUpperCase())}
                            placeholder="ZW"
                            maxLength={2}
                            className="font-mono"
                          />
                        </div>
                        <div className="flex items-end">
                          <Button
                            type="button"
                            onClick={handleAddQualityToList}
                            size="sm"
                            variant="outline"
                            className="w-full"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Toevoegen
                          </Button>
                        </div>
                      </div>

                      {/* Preview van wat er wordt aangemaakt */}
                      {newQualityName && newQualitySuffix && (
                        <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2 mb-3">
                          💡 Dit maakt: <span className="font-mono font-bold">{newMaterialPrefix}{newQualitySuffix}</span> - {newQualityName}
                          <br />
                          Plaatnummers: <span className="font-mono">{newMaterialPrefix}{newQualitySuffix}-001, {newMaterialPrefix}{newQualitySuffix}-002, ...</span>
                        </div>
                      )}

                      {/* Lijst van toegevoegde kwaliteiten */}
                      {qualitiesList.length > 0 && (
                        <div className="space-y-2">
                          <label className="text-sm font-medium">
                            Toegevoegde kwaliteiten ({qualitiesList.length}):
                          </label>
                          {qualitiesList.map((quality, index) => (
                            <div key={index} className="flex items-center justify-between bg-white border rounded p-2">
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-primary">
                                  {newMaterialPrefix}{quality.suffix}
                                </span>
                                <span className="text-sm text-muted-foreground">→</span>
                                <span className="text-sm">{quality.name}</span>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemoveQuality(index)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Submit button */}
                  {qualitiesList.length > 0 && (
                    <Button
                      onClick={handleSubmitMaterials}
                      disabled={addMaterialMutation.isPending}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {qualitiesList.length} Materiaal{qualitiesList.length > 1 ? 'typen' : 'type'} Aanmaken
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}

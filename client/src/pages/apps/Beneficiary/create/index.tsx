import { PageBreadcrumb } from '../../../../components'
import { useNavigate } from 'react-router-dom'

const BeneficiaryCreate = () => {
  const navigate = useNavigate();
  return (
    <>
      <PageBreadcrumb title='Create Beneficiary' name='Create Beneficiary' breadCrumbItems={["Apps", "Beneficiary", "Create"]} />

      <div className="mt-6">
        <div className="card">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Create New Beneficiary</h2>
            <form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name</label>
                  <input type="text" className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600" placeholder="Enter full name" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input type="email" className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600" placeholder="Enter email" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Phone</label>
                  <input type="tel" className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600" placeholder="Enter phone" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Status</label>
                  <select className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600">
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <button type="submit" className="btn bg-primary text-white">Save</button>
                <button type="button" onClick={() => navigate("/apps/beneficiary")} className="btn bg-slate-200 dark:bg-slate-700">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}

export default BeneficiaryCreate
